-- Admins review reports on /admin: dismiss them, or remove the reported person.
-- A report is open until resolved_at is set.

alter table public.reports
  add column resolved_at timestamptz,
  add column resolution text check (resolution in ('dismissed','removed')),
  add constraint reports_resolution_set check ((resolved_at is null) = (resolution is null));

-- The admin queue lists open reports, oldest first.
create index reports_open on public.reports (created_at) where resolved_at is null;
