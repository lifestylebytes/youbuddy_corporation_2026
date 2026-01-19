create extension if not exists "uuid-ossp";

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text,
  is_pro boolean not null default false,
  is_admin boolean not null default false,
  plan text not null default 'basic',
  start_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists day_plans (
  id uuid primary key default uuid_generate_v4(),
  notion_id text unique,
  day_number int not null unique,
  title text not null,
  theme text not null,
  created_at timestamptz not null default now()
);

create table if not exists day_tasks (
  id uuid primary key default uuid_generate_v4(),
  notion_id text unique,
  day_number int not null,
  type text not null,
  title text not null,
  description text not null,
  eta_minutes int not null default 10,
  order_index int not null default 0,
  tier text not null default 'basic',
  release_at timestamptz,
  payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists day_tasks_day_idx on day_tasks(day_number, order_index);

create table if not exists task_completions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  day_task_id uuid not null references day_tasks(id) on delete cascade,
  day_number int not null,
  completed_at timestamptz not null default now(),
  unique (user_id, day_task_id, day_number)
);

create table if not exists user_sentences (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  day_task_id uuid not null references day_tasks(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists user_notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  day_task_id uuid not null references day_tasks(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists user_unknowns (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  day_task_id uuid not null references day_tasks(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists user_videos (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  day_task_id uuid not null references day_tasks(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists user_recordings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  day_task_id uuid not null references day_tasks(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists daily_stamps (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  day_number int not null,
  stamped_at timestamptz not null default now(),
  unique (user_id, day_number)
);

create table if not exists community_messages (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table day_plans enable row level security;
alter table day_tasks enable row level security;
alter table task_completions enable row level security;
alter table user_sentences enable row level security;
alter table user_notes enable row level security;
alter table user_unknowns enable row level security;
alter table user_videos enable row level security;
alter table user_recordings enable row level security;
alter table daily_stamps enable row level security;
alter table community_messages enable row level security;

create policy "profiles_self" on profiles
  for select using (auth.uid() = id);

create policy "profiles_insert_self" on profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_self" on profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "plans_read" on day_plans
  for select using (true);

create policy "tasks_read" on day_tasks
  for select using (true);

create policy "completions_self" on task_completions
  for select using (auth.uid() = user_id);

create policy "completions_insert_self" on task_completions
  for insert with check (auth.uid() = user_id);

create policy "sentences_self" on user_sentences
  for select using (auth.uid() = user_id);

create policy "sentences_insert_self" on user_sentences
  for insert with check (auth.uid() = user_id);

create policy "notes_self" on user_notes
  for select using (auth.uid() = user_id);

create policy "notes_insert_self" on user_notes
  for insert with check (auth.uid() = user_id);

create policy "unknowns_self" on user_unknowns
  for select using (auth.uid() = user_id);

create policy "unknowns_insert_self" on user_unknowns
  for insert with check (auth.uid() = user_id);

create policy "videos_self" on user_videos
  for select using (auth.uid() = user_id);

create policy "videos_insert_self" on user_videos
  for insert with check (auth.uid() = user_id);

create policy "recordings_self" on user_recordings
  for select using (auth.uid() = user_id);

create policy "recordings_insert_self" on user_recordings
  for insert with check (auth.uid() = user_id);

create policy "stamps_self" on daily_stamps
  for select using (auth.uid() = user_id);

create policy "stamps_insert_self" on daily_stamps
  for insert with check (auth.uid() = user_id);

create policy "messages_read" on community_messages
  for select using (true);

create policy "messages_write" on community_messages
  for insert with check (auth.uid() = user_id);

create table if not exists push_subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table push_subscriptions enable row level security;

create policy "push_read_self" on push_subscriptions
  for select using (auth.uid() = user_id);

create policy "push_insert_self" on push_subscriptions
  for insert with check (auth.uid() = user_id);

create policy "push_update_self" on push_subscriptions
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('challenge-videos', 'challenge-videos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('challenge-recordings', 'challenge-recordings', false)
on conflict (id) do nothing;

create policy "videos_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'challenge-videos' and auth.uid() = owner
  );

create policy "videos_select_own" on storage.objects
  for select using (
    bucket_id = 'challenge-videos' and auth.uid() = owner
  );

create policy "recordings_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'challenge-recordings' and auth.uid() = owner
  );

create policy "recordings_select_own" on storage.objects
  for select using (
    bucket_id = 'challenge-recordings' and auth.uid() = owner
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, start_date)
  values (new.id, new.email, now()::date)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table profiles add column if not exists display_name text;
alter table profiles add column if not exists is_admin boolean not null default false;

create or replace function public.day_completion_count(target_day int)
returns int
language sql
security definer
as $$
  select count(*)::int from daily_stamps where day_number = target_day;
$$;
