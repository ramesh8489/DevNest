-- DevNest Supabase Schema & Row-Level Security (RLS)
-- Run this entire script in the Supabase SQL Editor:
-- https://supabase.com/dashboard/project/klwppjipjpwsfeermjvb/sql/new

-- 1. Private schema for security helper functions
create schema if not exists private;

-- 2. Profiles table (stores user role, display info, and developer portfolio profile)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  username text not null default '',
  role text not null default 'user' check (role in ('admin', 'user')),
  profile_data jsonb not null default '{}'::jsonb,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Projects table (per-user projects synced across devices)
create table if not exists public.projects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_id_idx on public.projects (user_id);

-- 4. User settings table (custom categories, preferences)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  custom_categories jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 5. Security helper in private schema (never exposed as public RPC)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.profiles
      where id = (select auth.uid())
        and role = 'admin'
    );
$$;

-- 6. Automatically create profile on signup; first registered account becomes Admin
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text;
  display_name text;
begin
  if not exists (select 1 from public.profiles) then
    assigned_role := 'admin';
  else
    assigned_role := 'user';
  end if;

  display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'User'), '@', 1)
  );

  insert into public.profiles (id, email, name, username, role, last_login_at)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    left(display_name, 60),
    case when assigned_role = 'admin' then 'admin' else '' end,
    assigned_role,
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 7. Prevent users from escalating their own role
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if current_user not in ('postgres', 'service_role', 'supabase_admin')
       and not private.is_admin() then
      raise exception 'Only an Admin can change user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();

-- 8. Explicit Data API grants (works even if automatic table grants are disabled)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;

-- 9. Enable Row-Level Security on all tables
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.user_settings enable row level security;

-- Profiles policies
drop policy if exists "Users can view own profile or admin can view all" on public.profiles;
create policy "Users can view own profile or admin can view all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or private.is_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()) and role = 'user');

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or private.is_admin())
  with check (id = (select auth.uid()) or private.is_admin());

drop policy if exists "Admins can delete non-admin profiles" on public.profiles;
create policy "Admins can delete non-admin profiles"
  on public.profiles for delete
  to authenticated
  using (
    private.is_admin()
    and id <> (select auth.uid())
    and role <> 'admin'
  );

-- Projects policies (per-user ownership)
drop policy if exists "Users can view own projects" on public.projects;
create policy "Users can view own projects"
  on public.projects for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can insert own projects" on public.projects;
create policy "Users can insert own projects"
  on public.projects for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can update own projects" on public.projects;
create policy "Users can update own projects"
  on public.projects for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete own projects" on public.projects;
create policy "Users can delete own projects"
  on public.projects for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- User settings policies (per-user ownership)
drop policy if exists "Users can view own settings" on public.user_settings;
create policy "Users can view own settings"
  on public.user_settings for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can insert own settings" on public.user_settings;
create policy "Users can insert own settings"
  on public.user_settings for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can update own settings" on public.user_settings;
create policy "Users can update own settings"
  on public.user_settings for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete own settings" on public.user_settings;
create policy "Users can delete own settings"
  on public.user_settings for delete
  to authenticated
  using (user_id = (select auth.uid()));
