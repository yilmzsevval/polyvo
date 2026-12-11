-- Polyvo initial schema. Run in Supabase SQL editor or with `supabase db push`.
-- Every table has row level security: users only see and change their own rows,
-- and group content only if they are a member.

create type public.cefr_level as enum ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');
create type public.plan_tier as enum ('free', 'plus', 'pro');

-- Profile: one row per auth user, created automatically on sign-up.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  native_language text not null default 'tr',
  target_language text not null default 'en',
  level public.cefr_level not null default 'A1',
  plan public.plan_tier not null default 'free',
  daily_goal_min int not null default 10 check (daily_goal_min between 5 and 120),
  reminder_time time default '20:00',
  xp int not null default 0,
  streak_days int not null default 0,
  last_active_date date,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lesson progress.
create table public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id text not null,
  completed_at timestamptz not null default now(),
  score int,
  primary key (user_id, lesson_id)
);

-- Speaking sessions with Mia (scenario or user-written).
create table public.speaking_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  scenario text not null,
  is_custom boolean not null default false,
  calm_mode boolean not null default false,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Mistake notebook: filled by the Mia function from the user's own sentences.
create table public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  said text not null,
  better text not null,
  why text not null,
  source text not null,
  times_seen int not null default 1,
  learned_at timestamptz,
  created_at timestamptz not null default now()
);
create index mistakes_user_idx on public.mistakes (user_id, learned_at);

-- Voice journal entries (audio files go to the private "journal" storage bucket).
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  prompt text not null,
  audio_path text,
  transcript text,
  seconds int,
  pronunciation int,
  fluency int,
  word_count int,
  created_at timestamptz not null default now()
);

-- Level-based groups.
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 60),
  level public.cefr_level not null,
  language text not null default 'en',
  owner_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.group_messages (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text,
  audio_path text,
  created_at timestamptz not null default now(),
  check (body is not null or audio_path is not null)
);

-- Tandem partners (language exchange).
create table public.tandem_matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'active', 'ended')),
  next_call_at timestamptz,
  created_at timestamptz not null default now(),
  check (user_a <> user_b)
);

-- Helpers -------------------------------------------------------------------

create function public.level_rank(l public.cefr_level) returns int
language sql immutable as $$ select array_position(enum_range(null::public.cefr_level), l) $$;

create function public.is_group_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid())
$$;

-- Row level security --------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.speaking_sessions enable row level security;
alter table public.mistakes enable row level security;
alter table public.journal_entries enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;
alter table public.tandem_matches enable row level security;

-- Profiles: read and update your own. Plan, XP and streak change only server-side.
create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid());
revoke update (plan, xp, streak_days) on public.profiles from authenticated;

-- Personal tables: full access to your own rows.
create policy "own rows" on public.lesson_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.speaking_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.mistakes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.journal_entries for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Groups: everyone signed in can list groups; create only at or below your level.
create policy "list groups" on public.groups for select to authenticated using (true);
create policy "create group at own level" on public.groups for insert to authenticated with check (
  owner_id = auth.uid()
  and public.level_rank(level) <= (select public.level_rank(p.level) from public.profiles p where p.id = auth.uid())
);

-- Membership: join only groups at or below your level; leave any time.
create policy "see members of my groups" on public.group_members for select using (public.is_group_member(group_id));
create policy "join unlocked group" on public.group_members for insert with check (
  user_id = auth.uid()
  and public.level_rank((select g.level from public.groups g where g.id = group_id))
      <= (select public.level_rank(p.level) from public.profiles p where p.id = auth.uid())
);
create policy "leave group" on public.group_members for delete using (user_id = auth.uid());

-- Messages: members read and post.
create policy "members read" on public.group_messages for select using (public.is_group_member(group_id));
create policy "members post" on public.group_messages for insert with check (user_id = auth.uid() and public.is_group_member(group_id));

-- Tandem: both sides can see their match.
create policy "my matches" on public.tandem_matches for select using (auth.uid() in (user_a, user_b));

-- Realtime for group chat.
alter publication supabase_realtime add table public.group_messages;

-- Private storage bucket for voice journal and voice messages.
insert into storage.buckets (id, name, public) values ('audio', 'audio', false) on conflict do nothing;
create policy "own audio" on storage.objects for all to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'audio' and (storage.foldername(name))[1] = auth.uid()::text);
