-- One row per student: the whole progress object the app keeps (lessons, review cards, streak, level).
create table public.progress (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

-- Each signed-in student can only read and write their own row.
create policy "Students read their own progress" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students add their own progress" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Students update their own progress" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.progress from anon;
grant select, insert, update on public.progress to authenticated;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger progress_touch before update on public.progress
  for each row execute function public.touch_updated_at();
