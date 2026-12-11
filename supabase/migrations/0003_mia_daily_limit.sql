-- Daily Mia limit per plan (pricing approved 2026-12-11): Free 5, Plus 10, Pro 20 minutes a day.
-- Speech runs on the device, so the server cannot measure talk time exactly. Each Mia reply
-- counts as 30 seconds (about two replies a minute), so the limit is stored in replies:
-- Free 10, Plus 20, Pro 40. Days are counted in UTC.

create table public.mia_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default (now() at time zone 'utc')::date,
  replies int not null default 0,
  primary key (user_id, day)
);

alter table public.mia_usage enable row level security;
-- Users can see their own usage; only use_mia_reply() below writes it.
create policy "own usage read" on public.mia_usage for select using (user_id = auth.uid());

create function public.mia_daily_reply_limit(p public.plan_tier) returns int
language sql immutable as $$
  select case p when 'pro' then 40 when 'plus' then 20 else 10 end
$$;

-- Counts one Mia reply for the signed-in user if today's limit allows it.
-- Returns whether it was allowed, how many replies are used today and the limit.
create function public.use_mia_reply()
returns table (allowed boolean, used int, reply_limit int)
language plpgsql security definer set search_path = public as $$
declare
  v_limit int;
  v_used int;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  select public.mia_daily_reply_limit(p.plan) into v_limit from public.profiles p where p.id = auth.uid();
  v_limit := coalesce(v_limit, public.mia_daily_reply_limit('free'));

  insert into public.mia_usage as u (user_id, day, replies)
  values (auth.uid(), (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set replies = u.replies + 1
    where u.replies < v_limit
  returning u.replies into v_used;

  if v_used is null then
    -- Limit already reached: nothing was counted.
    select u.replies into v_used from public.mia_usage u
      where u.user_id = auth.uid() and u.day = (now() at time zone 'utc')::date;
    return query select false, v_used, v_limit;
  else
    return query select true, v_used, v_limit;
  end if;
end;
$$;

revoke execute on function public.use_mia_reply() from public, anon;
grant execute on function public.use_mia_reply() to authenticated;

-- Fix: in 0001, "revoke update (plan, xp, streak_days)" has no effect while the table-wide
-- UPDATE grant exists, so a user could set their own plan to 'pro'. Grant only the columns
-- users may change themselves.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, native_language, target_language, level, daily_goal_min, reminder_time, last_active_date)
  on public.profiles to authenticated;
