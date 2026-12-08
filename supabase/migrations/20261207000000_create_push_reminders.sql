create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

create policy "Users can manage their own push subscriptions"
  on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
revoke all on public.push_subscriptions from public, anon;
grant select on public.health_records to service_role;

create table if not exists public.push_reminder_deliveries (
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  local_date date not null,
  created_at timestamptz not null default now(),
  primary key (subscription_id, local_date)
);

alter table public.push_reminder_deliveries enable row level security;
revoke all on public.push_reminder_deliveries from public, anon, authenticated;
grant all on public.push_reminder_deliveries to service_role;
