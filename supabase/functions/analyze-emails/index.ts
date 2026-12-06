// Called by the site (signed-in user). The real work is in _shared/analyzeUser.ts.
import { analyzeForUser } from '../_shared/analyzeUser.ts';
import { adminClient, corsHeaders, json, requireUser } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ ok: false, code: 'method_not_allowed' }, 405);

  try {
    const db = adminClient();
    const user = await requireUser(req, db);
    if (!user) return json({ ok: false, code: 'unauthorized' }, 401);
    return json(await analyzeForUser(db, user));
  } catch (err) {
    console.error('analyze-emails failed:', err instanceof Error ? err.message : err);
    return json({ ok: false, code: 'server_error' }, 500);
  }
});
