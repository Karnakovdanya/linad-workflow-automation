# LINAD Workflow Automation

Incoming Gmail, analysed by AI and shown as one clear table, with Telegram alerts for what matters.

**Live demo:** https://linad-workflow.daniliysan.workers.dev/ (visitors see fictional sample data only)

## What it does

- Reads the Gmail inbox with **read-only** access (it never sends, deletes or changes mail)
- AI returns four things per email: summary, importance, reply required, sentiment
- Sends a Telegram notification for important emails or those needing a reply
- Checks for new mail automatically every 15 minutes
- Interface in English, German and Russian; works on desktop, tablet and phone

## How it works

```
Gmail → Supabase Edge Functions → Cloudflare Workers AI → Postgres → Web table
                                                              └──→ Telegram
```

## Stack

React · TypeScript · Vite · Tailwind CSS · Supabase (Postgres, Auth, Edge Functions, Cron, Vault) ·
Gmail API with OAuth 2.0 · Cloudflare Workers AI · Telegram Bot API

## Security and privacy

- Row Level Security: each user can read only their own data
- Refresh tokens are stored in a table the browser cannot access
- All secrets live in server-side settings, none in this repository
- AI output is validated before it is saved; email text is treated as untrusted input

## Run locally

```bash
npm install
cp .env.example .env   # add your Supabase URL and publishable key
npm run dev
```

Without keys the app runs in Demo Mode.

To set up the backend: run the SQL files in `supabase/migrations/` in order, deploy the functions in
`supabase/functions/`, and add these function secrets: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`SITE_URL`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`,
`TELEGRAM_OWNER_EMAIL`. Replace the project URL in `config.toml` and in the scheduling migration with your own.

## Limitations

The Google app is in Testing mode, so only approved test users can connect Gmail and access must be
renewed weekly. The project runs on free tiers with their usual limits.

## About

Built with Claude Code. Product requirements, design decisions, service setup and testing by me.
