// Step 2: Google redirects the browser here after the user clicks Allow (or Cancel).
// We swap the one-time code for a refresh token, store it in a locked table, and send
// the user back to the site. The token never reaches the browser.
import { adminClient, env, GMAIL_SCOPE, GOOGLE_TOKEN_URL, redirectUri } from '../_shared/common.ts';

const STATE_MAX_AGE_MS = 10 * 60 * 1000;

Deno.serve(async (req) => {
  const site = env('SITE_URL');
  const back = (result: 'connected' | 'denied' | 'error') =>
    Response.redirect(`${site}/?gmail=${result}`, 302);

  try {
    const url = new URL(req.url);
    const state = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    const googleError = url.searchParams.get('error');
    if (!state) return back('error');

    const db = adminClient();

    // The state is single-use: consume it, and make sure it is fresh.
    const { data: saved } = await db
      .from('oauth_states')
      .delete()
      .eq('state', state)
      .select('user_id, created_at')
      .maybeSingle();
    if (!saved || Date.now() - Date.parse(saved.created_at) > STATE_MAX_AGE_MS) return back('error');

    if (googleError) return back(googleError === 'access_denied' ? 'denied' : 'error');
    if (!code) return back('error');

    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env('GOOGLE_CLIENT_ID'),
        client_secret: env('GOOGLE_CLIENT_SECRET'),
        redirect_uri: redirectUri(),
        grant_type: 'authorization_code',
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token || !tokens.refresh_token) return back('error');
    // The user can untick the permission on Google's screen — then we have nothing to read.
    if (!String(tokens.scope ?? '').split(' ').includes(GMAIL_SCOPE)) return back('denied');

    const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!profileRes.ok) return back('error');
    const profile = await profileRes.json();

    const { data: connection, error: connError } = await db
      .from('connections')
      .upsert(
        {
          user_id: saved.user_id,
          provider: 'gmail',
          status: 'connected',
          account_label: profile.emailAddress ?? null,
          last_checked_at: new Date().toISOString(),
          last_error: null,
        },
        { onConflict: 'user_id,provider' },
      )
      .select('id')
      .single();
    if (connError) throw connError;

    const { error: secretError } = await db.from('connection_secrets').upsert(
      {
        connection_id: connection.id,
        user_id: saved.user_id,
        refresh_token: tokens.refresh_token,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'connection_id' },
    );
    if (secretError) throw secretError;

    return back('connected');
  } catch (err) {
    console.error('gmail-oauth-callback failed:', err instanceof Error ? err.message : err);
    return back('error');
  }
});
