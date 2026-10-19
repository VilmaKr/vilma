-- The privacy policy promises that help-button reports are deleted after one year at the latest.
-- Every night at 03:30 (UTC), reports older than a year are deleted automatically.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-old-reports',
  '30 3 * * *',
  $$delete from public.reports where created_at < now() - interval '1 year'$$
);
