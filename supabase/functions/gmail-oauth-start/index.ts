// Step 1 of connecting Gmail: the signed-in user asks for the Google consent URL.
// Returns { ok: true, url } — the browser then navigates to Google.
import { adminClient, corsHeaders, env, GMAIL_SCOPE, json, redirectUri, requireUser } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ ok: false, code: 'method_not_allowed' }, 405);

  try {
    const db = adminClient();
    const user = await requireUser(req, db);
    if (!user) return json({ ok: false, code: 'unauthorized' }, 401);

    // Housekeeping: forget unused sign-in attempts older than an hour.
    await db.from('oauth_states').delete().lt('created_at', new Date(Date.now() - 3_600_000).toISOString());

    // One-time value that ties Google's redirect back to this exact user (CSRF protection).
    const state = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll('-', '');
    const { error } = await db.from('oauth_states').insert({ state, user_id: user.id, provider: 'gmail' });
    if (error) throw error;

    const params = new URLSearchParams({
      client_id: env('GOOGLE_CLIENT_ID'),
      redirect_uri: redirectUri(),
      response_type: 'code',
      scope: GMAIL_SCOPE, // read-only
      access_type: 'offline', // gives us a refresh token so we can sync later
      prompt: 'consent',
      state,
    });
    return json({ ok: true, url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` });
  } catch (err) {
    console.error('gmail-oauth-start failed:', err instanceof Error ? err.message : err);
    return json({ ok: false, code: 'server_error' }, 500);
  }
});
