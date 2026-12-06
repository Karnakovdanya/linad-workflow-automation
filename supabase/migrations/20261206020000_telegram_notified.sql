-- Remember which emails already triggered a Telegram notification, so none is sent twice.
alter table public.email_analyses add column notified_at timestamptz;
