-- The teacher page now opens each student to show what happened: scores per lesson, the questions they
-- missed, their words and streak. teacher_students also returns the account number (to open the student's
-- visits in PostHog) and the whole progress object. Still nothing for anyone outside public.teachers.
drop function public.teacher_students();

create function public.teacher_students()
returns table (
  id uuid, email text, provider text, joined timestamptz, last_sign_in timestamptz, last_activity timestamptz,
  lessons int, suns int, words int, level text, progress jsonb
)
language sql stable security definer set search_path = '' as $$
  select u.id,
    u.email::text,
    u.raw_app_meta_data->>'provider',
    u.created_at,
    u.last_sign_in_at,
    p.updated_at,
    (select count(*) from jsonb_each(coalesce(p.data->'lessons', '{}')) l where (l.value->>'done')::boolean)::int,
    (select coalesce(sum((l.value->>'suns')::int), 0) from jsonb_each(coalesce(p.data->'lessons', '{}')) l)::int,
    (select count(*) from jsonb_each(coalesce(p.data->'cards', '{}')) c where c.value->>'kind' = 'word')::int,
    p.data->>'level',
    coalesce(p.data, '{}'::jsonb)
  from auth.users u
  left join public.progress p on p.user_id = u.id
  where public.is_teacher()
  order by greatest(u.last_sign_in_at, p.updated_at) desc nulls last;
$$;

revoke all on function public.teacher_students() from public, anon;
grant execute on function public.teacher_students() to authenticated;
