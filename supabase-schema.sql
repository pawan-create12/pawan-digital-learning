-- PAWAN DIGITAL LEARNING: Supabase schema
-- Run this in Supabase SQL Editor before using the app.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student','owner_admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.admissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  student_name text not null,
  father_name text not null,
  mother_name text,
  dob date,
  mobile text not null,
  whatsapp text,
  contact_email text,
  course text not null,
  subjects text,
  address text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

-- Create a profile automatically for every newly registered user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper function: checks role without exposing profile data.
create or replace function public.is_owner_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner_admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.admissions enable row level security;

drop policy if exists "Read own profile or admin reads all" on public.profiles;
create policy "Read own profile or admin reads all"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_owner_admin());

drop policy if exists "Admin updates profiles" on public.profiles;
create policy "Admin updates profiles"
on public.profiles for update to authenticated
using (public.is_owner_admin())
with check (public.is_owner_admin());

drop policy if exists "Student reads own admission or admin reads all" on public.admissions;
create policy "Student reads own admission or admin reads all"
on public.admissions for select to authenticated
using (student_id = auth.uid() or public.is_owner_admin());

drop policy if exists "Student creates own admission" on public.admissions;
create policy "Student creates own admission"
on public.admissions for insert to authenticated
with check (student_id = auth.uid() and status = 'pending');

drop policy if exists "Admin updates admissions" on public.admissions;
create policy "Admin updates admissions"
on public.admissions for update to authenticated
using (public.is_owner_admin())
with check (public.is_owner_admin());

-- IMPORTANT: Register your account through the app first.
-- Then replace YOUR_AUTH_USER_UUID with your Auth user's UUID and run:
-- update public.profiles set role = 'owner_admin' where id = 'YOUR_AUTH_USER_UUID';
-- Do NOT expose the service_role key in browser code.
