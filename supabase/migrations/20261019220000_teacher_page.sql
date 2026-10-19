-- Vilma's private teacher page (#/vilma in the app). Nothing in the app links to it, and only the
-- accounts listed in public.teachers get anything back: for everyone else these functions return
-- no rows (or change nothing), as if the page didn't exist.
create table public.teachers (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.teachers enable row level security;
revoke all on public.teachers from anon, authenticated;

insert into public.teachers (user_id)
  select id from auth.users where email = 'krstevska.vilma95@gmail.com';

create function public.is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teachers where user_id = (select auth.uid()));
$$;

-- One row per student: when they joined and came back, and a summary of their progress.
create function public.teacher_students()
returns table (
  email text, provider text, joined timestamptz, last_sign_in timestamptz, last_activity timestamptz,
  lessons int, suns int, words int, level text
)
language sql stable security definer set search_path = '' as $$
  select u.email::text,
    u.raw_app_meta_data->>'provider',
    u.created_at,
    u.last_sign_in_at,
    p.updated_at,
    (select count(*) from jsonb_each(coalesce(p.data->'lessons', '{}')) l where (l.value->>'done')::boolean)::int,
    (select coalesce(sum((l.value->>'suns')::int), 0) from jsonb_each(coalesce(p.data->'lessons', '{}')) l)::int,
    (select count(*) from jsonb_each(coalesce(p.data->'cards', '{}')) c where c.value->>'kind' = 'word')::int,
    p.data->>'level'
  from auth.users u
  left join public.progress p on p.user_id = u.id
  where public.is_teacher()
  order by greatest(u.last_sign_in_at, p.updated_at) desc nulls last;
$$;

-- The latest messages from the help button, with the student's e-mail when they were signed in.
create function public.teacher_reports()
returns table (id bigint, created_at timestamptz, ref text, kind text, message text, context jsonb, email text, status text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.created_at, r.ref, r.kind, r.message, r.context, u.email::text, r.status
  from public.reports r
  left join auth.users u on u.id = r.user_id
  where public.is_teacher()
  order by r.status = 'done', r.created_at desc
  limit 100;
$$;

create function public.teacher_set_report(report_id bigint, new_status text) returns void
language sql volatile security definer set search_path = '' as $$
  update public.reports set status = new_status
  where id = report_id and new_status in ('new', 'done') and public.is_teacher();
$$;

revoke all on function public.is_teacher(), public.teacher_students(), public.teacher_reports(), public.teacher_set_report(bigint, text) from public, anon;
grant execute on function public.is_teacher(), public.teacher_students(), public.teacher_reports(), public.teacher_set_report(bigint, text) to authenticated;
