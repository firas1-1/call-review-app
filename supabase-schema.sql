-- =============================================
-- Run this SQL in your Supabase SQL Editor
-- =============================================

-- 1. Create profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null,
  role text not null default 'team' check (role in ('manager', 'team')),
  created_at timestamp with time zone default now(),
  created_by uuid references auth.users on delete set null
);

-- 2. Create calls table
create table public.calls (
  id uuid default gen_random_uuid() primary key,
  uploaded_by uuid references public.profiles(id) on delete cascade not null,
  order_id text not null,
  file_url text not null,
  file_name text not null,
  score integer check (score >= 0 and score <= 10),
  manager_notes text,
  status text not null default 'pending' check (status in ('pending', 'reviewed')),
  created_at timestamp with time zone default now(),
  reviewed_at timestamp with time zone
);

-- 3. Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.calls enable row level security;

-- 4. RLS Policies for profiles
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Managers can view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'manager'
    )
  );

create policy "Service role can insert profiles"
  on public.profiles for insert
  with check (true);

create policy "Service role can delete profiles"
  on public.profiles for delete
  using (true);

-- 5. RLS Policies for calls
create policy "Team members can insert their own calls"
  on public.calls for insert
  with check (auth.uid() = uploaded_by);

create policy "Team members can view their own calls"
  on public.calls for select
  using (auth.uid() = uploaded_by);

create policy "Managers can view all calls"
  on public.calls for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'manager'
    )
  );

create policy "Managers can update calls (for scoring)"
  on public.calls for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'manager'
    )
  );

create policy "Service role can delete calls"
  on public.calls for delete
  using (true);

-- 6. Create storage bucket for call recordings
insert into storage.buckets (id, name, public) values ('calls', 'calls', true);

create policy "Team members can upload calls"
  on storage.objects for insert
  with check (bucket_id = 'calls' and auth.role() = 'authenticated');

create policy "Anyone can view calls"
  on storage.objects for select
  using (bucket_id = 'calls');

-- =============================================
-- AFTER running this SQL, create your manager account:
-- Go to Authentication > Users > Add User
-- Then run this to set them as manager:
--
-- INSERT INTO public.profiles (id, email, full_name, role)
-- VALUES ('USER_ID_FROM_AUTH', 'manager@email.com', 'Manager Name', 'manager');
-- =============================================
