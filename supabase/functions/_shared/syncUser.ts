// Reads the newest Inbox messages from Gmail (READ-ONLY) for one user and stores the ones we have
// not seen yet. Never sends, deletes or modifies anything in Gmail.
// Used both by the "Sync now" button (gmail-sync) and by the schedule (scheduled-sync).
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { env, GOOGLE_TOKEN_URL } from './common.ts';
import { toEmailRow, type EmailRow, type GmailMessage } from './gmail.ts';

const MAX_MESSAGES = 20;
const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me';

export type SyncResult =
  | { ok: true; fetched: number; inserted: number; failed: number }
  | { ok: false; code: 'not_connected' | 'reauth_required' | 'google_error' };

export async function syncGmailForUser(db: SupabaseClient, userId: string): Promise<SyncResult> {
  const { data: connection } = await db
    .from('connections')
    .select('id, status')
    .eq('user_id', userId)
    .eq('provider', 'gmail')
    .maybeSingle();
  if (!connection || connection.status !== 'connected') return { ok: false, code: 'not_connected' };

  const { data: secret } = await db
    .from('connection_secrets')
    .select('refresh_token')
    .eq('connection_id', connection.id)
    .maybeSingle();
  if (!secret) return { ok: false, code: 'not_connected' };

  // Get a short-lived access token from the stored refresh token.
  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env('GOOGLE_CLIENT_ID'),
      client_secret: env('GOOGLE_CLIENT_SECRET'),
      refresh_token: secret.refresh_token,
      grant_type: 'refresh_token',
    }),
  });
  const tokens = await tokenRes.json();
  if (!tokenRes.ok) {
    if (tokens.error === 'invalid_grant') {
      // Expired (7 days in Google's Testing mode) or revoked by the user: ask to reconnect.
      await db
        .from('connections')
        .update({ status: 'revoked', last_error: 'Google access expired or was revoked.' })
        .eq('id', connection.id);
      await db.from('connection_secrets').delete().eq('connection_id', connection.id);
      return { ok: false, code: 'reauth_required' };
    }
    return { ok: false, code: 'google_error' };
  }
  const auth = { Authorization: `Bearer ${tokens.access_token}` };

  const listRes = await fetch(`${GMAIL}/messages?labelIds=INBOX&maxResults=${MAX_MESSAGES}`, { headers: auth });
  if (!listRes.ok) return { ok: false, code: 'google_error' };
  const ids: string[] = ((await listRes.json()).messages ?? []).map((m: { id: string }) => m.id);

  // Deduplicate by Gmail message ID: only fetch what we do not have yet.
  let known = new Set<string>();
  if (ids.length > 0) {
    const { data: existing } = await db
      .from('emails')
      .select('provider_message_id')
      .eq('user_id', userId)
      .eq('provider', 'gmail')
      .in('provider_message_id', ids);
    known = new Set((existing ?? []).map((r: { provider_message_id: string }) => r.provider_message_id));
  }

  const rows: EmailRow[] = [];
  let failed = 0;
  for (const id of ids.filter((i) => !known.has(i))) {
    try {
      const res = await fetch(`${GMAIL}/messages/${id}?format=full`, { headers: auth });
      if (!res.ok) throw new Error(`Gmail returned ${res.status}`);
      rows.push(toEmailRow((await res.json()) as GmailMessage, userId));
    } catch (err) {
      failed++; // one unreadable message must not lose the others
      console.error('Could not read message:', err instanceof Error ? err.message : err);
    }
  }

  if (rows.length > 0) {
    const { error } = await db
      .from('emails')
      .upsert(rows, { onConflict: 'user_id,provider,provider_message_id', ignoreDuplicates: true });
    if (error) throw error;
  }

  await db
    .from('connections')
    .update({
      last_checked_at: new Date().toISOString(),
      last_error: failed > 0 ? `${failed} message(s) could not be read.` : null,
    })
    .eq('id', connection.id);

  return { ok: true, fetched: ids.length, inserted: rows.length, failed };
}
