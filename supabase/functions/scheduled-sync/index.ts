// Runs on a schedule (pg_cron, every 15 minutes): for every connected Gmail account it reads new
// mail (read-only), analyses it and sends Telegram notifications. Nothing in Gmail is changed.
//
// Not callable from the site: the caller must send the schedule's private secret, which lives only
// in the database (Vault) and is checked there.
import { analyzeForUser } from '../_shared/analyzeUser.ts';
import { adminClient, json } from '../_shared/common.ts';
import { syncGmailForUser } from '../_shared/syncUser.ts';

const MAX_ACCOUNTS = 20;
const MAX_ANALYSIS_ROUNDS = 3;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false, code: 'method_not_allowed' }, 405);

  try {
    const db = adminClient();
    const candidate = req.headers.get('x-cron-secret') ?? '';
    const { data: allowed } = candidate ? await db.rpc('check_cron_secret', { candidate }) : { data: false };
    if (allowed !== true) return json({ ok: false, code: 'unauthorized' }, 401);

    const { data: connections } = await db
      .from('connections')
      .select('user_id')
      .eq('provider', 'gmail')
      .eq('status', 'connected')
      .limit(MAX_ACCOUNTS);

    const summary = { accounts: 0, inserted: 0, analysed: 0, notified: 0, problems: 0 };
    for (const { user_id } of connections ?? []) {
      summary.accounts++;
      try {
        const sync = await syncGmailForUser(db, user_id);
        if (!sync.ok) {
          summary.problems++;
          continue; // e.g. reconnect needed: the site shows it the next time the owner opens it
        }
        summary.inserted += sync.inserted;

        const { data: authUser } = await db.auth.admin.getUserById(user_id);
        for (let round = 0; round < MAX_ANALYSIS_ROUNDS; round++) {
          const ai = await analyzeForUser(db, { id: user_id, email: authUser.user?.email });
          if (!ai.ok) {
            if (ai.code === 'ai_unavailable') summary.analysed += ai.analysed;
            break;
          }
          summary.analysed += ai.analysed;
          summary.notified += ai.notified;
          if (ai.analysed === 0 || ai.remaining === 0) break;
        }
      } catch (err) {
        summary.problems++;
        console.error('Scheduled sync failed for one account:', err instanceof Error ? err.message : err);
      }
    }
    return json({ ok: true, ...summary });
  } catch (err) {
    console.error('scheduled-sync failed:', err instanceof Error ? err.message : err);
    return json({ ok: false, code: 'server_error' }, 500);
  }
});
