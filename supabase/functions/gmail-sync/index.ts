// Called by the site's "Sync now" button (signed-in user). The real work is in _shared/syncUser.ts.
//
// Returns HTTP 200 with { ok, code } for expected situations (e.g. access expired) so the
// site can react; non-2xx is used only for unauthorised / unexpected failures.
import { adminClient, corsHeaders, json, requireUser } from '../_shared/common.ts';
import { syncGmailForUser } from '../_shared/syncUser.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ ok: false, code: 'method_not_allowed' }, 405);

  try {
    const db = adminClient();
    const user = await requireUser(req, db);
    if (!user) return json({ ok: false, code: 'unauthorized' }, 401);
    return json(await syncGmailForUser(db, user.id));
  } catch (err) {
    console.error('gmail-sync failed:', err instanceof Error ? err.message : err);
    return json({ ok: false, code: 'server_error' }, 500);
  }
});
