-- LINAD Workflow Automation — Gmail connection (Phase 3)
--
-- Apply once: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
--
-- Two LOCKED tables. Row Level Security is on and there are NO policies and NO grants for
-- the browser roles (anon / authenticated), so only server-side functions (service_role)
-- can touch them. The browser can never read a Gmail token.

-- The Gmail refresh token. Never exposed to the browser.
create table public.connection_secrets (
  connection_id uuid primary key references public.connections (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  refresh_token text not null,
  updated_at    timestamptz not null default now()
);

-- One-time "state" values that protect the Google sign-in redirect against forgery.
create table public.oauth_states (
  state      text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  provider   text not null check (provider in ('gmail')),
  created_at timestamptz not null default now()
);

alter table public.connection_secrets enable row level security;
alter table public.oauth_states       enable row level security;

revoke all on public.connection_secrets, public.oauth_states from anon, authenticated;
grant  all on public.connection_secrets, public.oauth_states to service_role;

-- Human-readable reason shown in the UI when a connection needs attention (never a token).
alter table public.connections add column last_error text;
