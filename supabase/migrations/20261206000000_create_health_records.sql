create table if not exists public.health_records (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.health_records enable row level security;

drop policy if exists "Users can read their own health record" on public.health_records;
create policy "Users can read their own health record"
  on public.health_records for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own health record" on public.health_records;
create policy "Users can create their own health record"
  on public.health_records for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own health record" on public.health_records;
create policy "Users can update their own health record"
  on public.health_records for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.health_records to authenticated;
revoke all on public.health_records from public, anon;
