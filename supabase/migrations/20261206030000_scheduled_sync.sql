-- Automatic mail check every 15 minutes.
-- The schedule calls the `scheduled-sync` Edge Function with a private random secret that lives
-- only in Supabase Vault. Nobody (site, browser, user) ever sees or types it.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- One-time random secret (created only if it does not exist yet).
select vault.create_secret(
  gen_random_uuid()::text || gen_random_uuid()::text,
  'cron_secret',
  'Private key the schedule uses to call scheduled-sync'
)
where not exists (select 1 from vault.secrets where name = 'cron_secret');

-- The Edge Function asks this to check the secret it received. Only the server role may call it.
create or replace function public.check_cron_secret(candidate text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'cron_secret' and decrypted_secret = candidate
  );
$$;

revoke all on function public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function public.check_cron_secret(text) to service_role;

-- Replace the job if it already exists, then (re)create it.
do $$
begin
  perform cron.unschedule('linad-scheduled-sync');
exception when others then
  null;
end $$;

select cron.schedule(
  'linad-scheduled-sync',
  '*/15 * * * *',
  $job$
  select net.http_post(
    url := 'https://wushjajrbchpguadncoa.supabase.co/functions/v1/scheduled-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $job$
);
