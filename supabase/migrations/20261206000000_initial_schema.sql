-- LINAD Workflow Automation — initial schema (Phase 2)
--
-- Apply once: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
--
-- Security model
--   * Users live in Supabase Auth (auth.users). Every row below belongs to one user.
--   * Row Level Security is ON for every table; a user can only SELECT their own rows.
--   * The browser (role "authenticated") has read-only access. It cannot insert, update
--     or delete anything. Writes happen server-side only (role "service_role", used by
--     Edge Functions), which bypasses RLS.
--   * The anonymous role (not signed in) has no access at all. Demo Mode uses local
--     fictional data and never touches these tables.
--   * No secrets (Gmail tokens, Telegram bot token) are stored here. They will be added
--     later in a separate table that the browser can never read.

-- ---------------------------------------------------------------------------
-- connections: non-secret status of each integration, per user
-- ---------------------------------------------------------------------------
create table public.connections (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  provider        text not null check (provider in ('gmail', 'telegram')),
  status          text not null default 'pending'
                    check (status in ('pending', 'connected', 'error', 'revoked')),
  account_label   text,              -- e.g. the connected Gmail address; never a token
  last_checked_at timestamptz,
  created_at      timestamptz not null default now(),
  unique (user_id, provider)
);

-- ---------------------------------------------------------------------------
-- emails: the original message, stored unchanged
-- ---------------------------------------------------------------------------
create table public.emails (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  provider            text not null default 'gmail' check (provider in ('gmail')),
  provider_message_id text not null,   -- Gmail message ID, used for deduplication
  from_name           text not null default '',
  from_email          text not null,
  to_recipients       jsonb not null default '[]'::jsonb
                        check (jsonb_typeof(to_recipients) = 'array'),
  subject             text not null default '',
  received_at         timestamptz not null,
  body                text not null,   -- original text, never replaced by an AI summary
  created_at          timestamptz not null default now(),
  unique (user_id, provider, provider_message_id),
  unique (id, user_id)                 -- lets email_analyses prove the owner matches
);

create index emails_user_received_idx on public.emails (user_id, received_at desc);

-- ---------------------------------------------------------------------------
-- email_analyses: the AI result, kept separate from the original email
-- ---------------------------------------------------------------------------
create table public.email_analyses (
  id             uuid primary key default gen_random_uuid(),
  email_id       uuid not null unique,
  user_id        uuid not null references auth.users (id) on delete cascade,
  status         text not null check (status in ('pending', 'completed', 'failed')),
  summary        text,
  importance     text check (importance in ('Important', 'Not important')),
  reply_required text check (reply_required in ('Yes', 'No')),
  sentiment      text check (sentiment in ('Positive', 'Neutral', 'Negative')),
  failure_reason text,                 -- set when status = 'failed'; analysis can be retried
  analyzed_at    timestamptz,
  created_at     timestamptz not null default now(),
  -- The analysis must belong to the same user as the email it describes.
  foreign key (email_id, user_id) references public.emails (id, user_id) on delete cascade,
  -- A completed analysis must contain all four agreed fields; nothing is invented.
  constraint completed_has_all_fields check (
    status <> 'completed'
    or (summary is not null and importance is not null
        and reply_required is not null and sentiment is not null)
  )
);

create index email_analyses_user_idx on public.email_analyses (user_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.connections    enable row level security;
alter table public.emails         enable row level security;
alter table public.email_analyses enable row level security;

create policy "Users read their own connections"
  on public.connections for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read their own emails"
  on public.emails for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read their own analyses"
  on public.email_analyses for select to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Grants (new tables are not exposed to the Data API automatically)
-- ---------------------------------------------------------------------------
revoke all on public.connections, public.emails, public.email_analyses from anon, authenticated;

grant select on public.connections, public.emails, public.email_analyses to authenticated;

-- Server-side functions write the data.
grant all on public.connections, public.emails, public.email_analyses to service_role;
