-- Add email tracking columns to wishlist table
alter table public.wishlist
add column if not exists reminder_email_sent boolean default false,
add column if not exists reconsider_email_sent boolean default false,
add column if not exists email_sent_at timestamp with time zone;

-- Create email_logs table to track all emails sent
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wishlist_id uuid references public.wishlist(id) on delete cascade,
  email_type text not null,
  recipient_email text not null,
  subject text not null,
  status text default 'sent',
  created_at timestamp with time zone default now()
);

-- Enable RLS for email_logs
alter table public.email_logs enable row level security;

-- Create RLS policies for email_logs
create policy "email_logs_select_own"
  on public.email_logs for select
  using (auth.uid() = user_id);

create policy "email_logs_insert_own"
  on public.email_logs for insert
  with check (auth.uid() = user_id);
