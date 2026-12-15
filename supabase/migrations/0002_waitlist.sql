-- Polyvo waitlist (landing page sign-ups)
-- Visitors (anon key) can only INSERT; nobody can read rows except service role / dashboard.
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  level text check (level in ('A1','A2','B1','B2','C1','C2','unsure')),
  native_language text check (char_length(native_language) <= 16),
  ui_lang text check (ui_lang in ('en','tr')),
  source text check (char_length(source) <= 64),
  created_at timestamptz not null default now(),
  constraint waitlist_email_format check (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' and char_length(email) <= 254)
);
create unique index if not exists waitlist_email_key on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

drop policy if exists "anyone can join waitlist" on public.waitlist;
create policy "anyone can join waitlist" on public.waitlist
  for insert to anon, authenticated with check (true);
-- no select/update/delete policies: sign-ups are private.

-- Explicit grant (do not rely on default privileges for the anon role).
grant insert on public.waitlist to anon, authenticated;
