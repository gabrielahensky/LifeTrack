-- Create profiles table for user data
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  currency text default 'IDR',
  monthly_budget decimal(15,2) default 0,
  language text default 'English',
  dark_mode boolean default false,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Create expenses table
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  amount decimal(15,2) not null,
  category text not null,
  date timestamp with time zone default now(),
  notes text,
  created_at timestamp with time zone default now()
);

-- Create income table
create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  amount decimal(15,2) not null,
  category text not null,
  date timestamp with time zone default now(),
  notes text,
  created_at timestamp with time zone default now()
);

-- Create wishlist table
create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  price decimal(15,2) not null,
  item_type text not null,
  status text default 'waiting',
  added_date timestamp with time zone default now(),
  reminder_date timestamp with time zone,
  reconsider_date timestamp with time zone,
  notes text,
  created_at timestamp with time zone default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.expenses enable row level security;
alter table public.income enable row level security;
alter table public.wishlist enable row level security;

-- Create RLS policies for profiles
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

create policy "profiles_delete_own"
  on public.profiles for delete
  using (auth.uid() = id);

-- Create RLS policies for expenses
create policy "expenses_select_own"
  on public.expenses for select
  using (auth.uid() = user_id);

create policy "expenses_insert_own"
  on public.expenses for insert
  with check (auth.uid() = user_id);

create policy "expenses_update_own"
  on public.expenses for update
  using (auth.uid() = user_id);

create policy "expenses_delete_own"
  on public.expenses for delete
  using (auth.uid() = user_id);

-- Create RLS policies for income
create policy "income_select_own"
  on public.income for select
  using (auth.uid() = user_id);

create policy "income_insert_own"
  on public.income for insert
  with check (auth.uid() = user_id);

create policy "income_update_own"
  on public.income for update
  using (auth.uid() = user_id);

create policy "income_delete_own"
  on public.income for delete
  using (auth.uid() = user_id);

-- Create RLS policies for wishlist
create policy "wishlist_select_own"
  on public.wishlist for select
  using (auth.uid() = user_id);

create policy "wishlist_insert_own"
  on public.wishlist for insert
  with check (auth.uid() = user_id);

create policy "wishlist_update_own"
  on public.wishlist for update
  using (auth.uid() = user_id);

create policy "wishlist_delete_own"
  on public.wishlist for delete
  using (auth.uid() = user_id);

-- Create trigger to auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
