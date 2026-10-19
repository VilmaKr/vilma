-- Problems and questions students send from the Elena help button.
-- Anyone using the app can send one (with or without an account); nobody can read them back
-- through the app. Vilma reads them from the Supabase dashboard or through Claude.
create table public.reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- Short code shown to the student after sending, to find the report again.
  ref text not null check (ref ~ '^[A-Z0-9]{4,8}$'),
  kind text not null check (kind in ('wrong', 'typo', 'broken', 'other')),
  message text not null default '' check (char_length(message) <= 2000),
  -- Where the student was: screen, lesson, step, question, device. Never their e-mail.
  context jsonb not null default '{}'::jsonb check (pg_column_size(context) <= 4000),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  status text not null default 'new' check (status in ('new', 'done'))
);

alter table public.reports enable row level security;

-- Signed-in students can only attach their own account; visitors without an account attach none.
create policy "Anyone can send a report" on public.reports
  for insert to anon, authenticated
  with check (user_id is not distinct from (select auth.uid()) and status = 'new');

revoke all on public.reports from anon, authenticated;
grant insert (ref, kind, message, context) on public.reports to anon, authenticated;
