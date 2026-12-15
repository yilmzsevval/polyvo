-- In-app subscriptions (RevenueCat). The revenuecat-webhook Edge Function is the only writer:
-- it receives every store event from RevenueCat and calls apply_billing_event() below with
-- the service role. Users can read their own plan but never change it (see 0003).

alter table public.profiles
  add column plan_expires_at timestamptz,
  -- event_timestamp_ms of the last event that changed the plan; older events that arrive late are ignored.
  add column plan_event_ms bigint not null default 0;

-- Every webhook delivery, for support and debugging. RevenueCat retries reuse the same id,
-- so the primary key also makes processing idempotent.
create table public.billing_events (
  id text primary key,
  type text not null,
  app_user_id text,
  user_id uuid references public.profiles (id) on delete set null,
  result text,
  payload jsonb not null,
  received_at timestamptz not null default now()
);

alter table public.billing_events enable row level security;
-- No policies: only the service role (the webhook) can read or write.
revoke all on public.billing_events from anon, authenticated;

-- p_mode:
--   'set'     the user now has p_plan (purchase, renewal, uncancel...)
--   'upgrade' set p_plan only if it is higher than the current plan (immediate product change)
--   'expire'  p_plan ended: drop to free, unless the user meanwhile moved to another plan
--   'log'     record only (cancellation, billing issue: access continues until EXPIRATION)
create function public.apply_billing_event(
  p_event_id text,
  p_type text,
  p_app_user_id text,
  p_user uuid,
  p_mode text,
  p_plan public.plan_tier,
  p_expires_at timestamptz,
  p_event_ms bigint,
  p_payload jsonb
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_current public.plan_tier;
  v_last bigint;
  v_result text;
  v_rank constant jsonb := '{"free":0,"plus":1,"pro":2}';
begin
  insert into public.billing_events (id, type, app_user_id, payload)
  values (p_event_id, p_type, p_app_user_id, p_payload)
  on conflict (id) do nothing;
  if not found then
    return 'duplicate';
  end if;

  if p_user is null then
    v_result := 'no_user';
  else
    select plan, plan_event_ms into v_current, v_last from public.profiles where id = p_user for update;
    if not found then
      v_result := 'unknown_user';
    elsif p_mode = 'log' then
      v_result := 'logged';
    elsif p_event_ms < v_last then
      v_result := 'stale';
    elsif p_mode = 'expire' then
      if v_current = p_plan then
        update public.profiles set plan = 'free', plan_expires_at = null, plan_event_ms = p_event_ms where id = p_user;
        v_result := 'expired';
      else
        v_result := 'expire_ignored';
      end if;
    elsif p_mode = 'upgrade' and (v_rank ->> p_plan::text)::int <= (v_rank ->> v_current::text)::int then
      v_result := 'not_an_upgrade';
    else
      update public.profiles set plan = p_plan, plan_expires_at = p_expires_at, plan_event_ms = p_event_ms where id = p_user;
      v_result := 'plan_' || p_plan::text;
    end if;
  end if;

  update public.billing_events set user_id = case when v_result in ('no_user', 'unknown_user') then null else p_user end,
    result = v_result where id = p_event_id;
  return v_result;
end;
$$;

revoke execute on function public.apply_billing_event(text, text, text, uuid, text, public.plan_tier, timestamptz, bigint, jsonb)
  from public, anon, authenticated;
grant execute on function public.apply_billing_event(text, text, text, uuid, text, public.plan_tier, timestamptz, bigint, jsonb)
  to service_role;

-- The shared Authorization value RevenueCat sends with every webhook. It lives in a schema the
-- API does not expose; only the webhook (service role) can read it through the function below.
-- Set or rotate it with:
--   insert into private.app_secrets (name, value) values ('revenuecat_webhook_auth', '<long random>')
--   on conflict (name) do update set value = excluded.value;
-- and paste the same value into RevenueCat › Integrations › Webhooks › Authorization header.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.app_secrets (
  name text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create function public.revenuecat_webhook_auth() returns text
language sql stable security definer set search_path = '' as $$
  select value from private.app_secrets where name = 'revenuecat_webhook_auth'
$$;

revoke execute on function public.revenuecat_webhook_auth() from public, anon, authenticated;
grant execute on function public.revenuecat_webhook_auth() to service_role;
