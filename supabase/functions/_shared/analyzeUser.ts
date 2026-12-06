// Analyses one user's stored emails with Cloudflare Workers AI and saves ONLY the four agreed
// fields: summary, importance, reply required, sentiment. The original email is never modified.
// Optionally sends a Telegram notification (owner only). Used by the site (analyze-emails) and
// by the schedule (scheduled-sync).
//
// Each call handles at most MAX_PER_RUN emails (keeps within the free daily AI allowance and the
// function time limit); callers repeat it while `remaining` > 0.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { ANALYSIS_SCHEMA, buildUserPrompt, parseAnalysis, SYSTEM_PROMPT, type Analysis } from './analysis.ts';
import { env } from './common.ts';
import { formatNotification, sendTelegram, shouldNotify } from './telegram.ts';

const MAX_PER_RUN = 8;
const DEFAULT_MODEL = '@cf/meta/llama-3.1-8b-instruct';

interface EmailRecord {
  id: string;
  from_name: string;
  from_email: string;
  subject: string;
  body: string;
  received_at: string;
}

class AiUnavailable extends Error {}

export type AnalyzeResult =
  | { ok: true; analysed: number; failed: number; notified: number; remaining: number }
  | { ok: false; code: 'ai_not_configured' }
  | { ok: false; code: 'ai_unavailable'; analysed: number; message: string };

async function askModel(email: EmailRecord): Promise<Analysis> {
  const account = env('CLOUDFLARE_ACCOUNT_ID');
  const model = Deno.env.get('CLOUDFLARE_AI_MODEL') || DEFAULT_MODEL;
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`;
  const from = email.from_name ? `${email.from_name} <${email.from_email}>` : email.from_email;
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildUserPrompt({ from, subject: email.subject, body: email.body }) },
  ];

  const call = async (withSchema: boolean) =>
    await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('CLOUDFLARE_API_TOKEN')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        max_tokens: 400,
        temperature: 0,
        ...(withSchema ? { response_format: { type: 'json_schema', json_schema: ANALYSIS_SCHEMA } } : {}),
      }),
    });

  // JSON mode first; if the model rejects it, ask again as plain text and validate ourselves.
  let res = await call(true);
  if (res.status === 400) res = await call(false);
  if (res.status === 401 || res.status === 403) throw new AiUnavailable('Cloudflare rejected the API token.');
  if (res.status === 429) throw new AiUnavailable('Cloudflare AI limit reached for now.');
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const msg = body?.errors?.[0]?.message ?? `Cloudflare returned ${res.status}`;
    throw new Error(String(msg).slice(0, 200));
  }
  const parsed = parseAnalysis(body.result?.response ?? body.result);
  if (!parsed.ok) throw new Error(parsed.reason);
  return parsed.value;
}

/**
 * Russian version of a summary, used ONLY for the owner's Telegram message (it is not saved and
 * is not an extra AI output field). Falls back to the original text if anything goes wrong.
 */
async function summaryForTelegram(summary: string): Promise<string> {
  if (/[А-Яа-яЁё]/.test(summary)) return summary; // already Russian
  try {
    const account = env('CLOUDFLARE_ACCOUNT_ID');
    const model = Deno.env.get('CLOUDFLARE_AI_MODEL') || DEFAULT_MODEL;
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('CLOUDFLARE_API_TOKEN')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'Translate the user text into natural Russian. Output only the translation, nothing else.' },
          { role: 'user', content: summary },
        ],
        max_tokens: 400,
        temperature: 0,
      }),
    });
    const body = await res.json().catch(() => null);
    const text = typeof body?.result?.response === 'string' ? body.result.response.trim() : '';
    return res.ok && body?.success && /[А-Яа-яЁё]/.test(text) ? text.slice(0, 600) : summary;
  } catch {
    return summary;
  }
}

export async function analyzeForUser(
  db: SupabaseClient,
  user: { id: string; email?: string | null },
): Promise<AnalyzeResult> {
  if (!Deno.env.get('CLOUDFLARE_ACCOUNT_ID') || !Deno.env.get('CLOUDFLARE_API_TOKEN')) {
    return { ok: false, code: 'ai_not_configured' };
  }

  // Emails that have no finished analysis yet (never analysed, or a previous attempt failed).
  const { data: done } = await db
    .from('email_analyses')
    .select('email_id')
    .eq('user_id', user.id)
    .eq('status', 'completed');
  const doneIds = new Set((done ?? []).map((r: { email_id: string }) => r.email_id));

  const { data: recent, error } = await db
    .from('emails')
    .select('id, from_name, from_email, subject, body, received_at')
    .eq('user_id', user.id)
    .order('received_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  const todo = ((recent ?? []) as EmailRecord[]).filter((e) => !doneIds.has(e.id));
  const batch = todo.slice(0, MAX_PER_RUN);

  // Telegram is optional and only for the owner: all three settings must exist and match.
  const tgToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
  const tgChat = Deno.env.get('TELEGRAM_CHAT_ID');
  const tgOwner = Deno.env.get('TELEGRAM_OWNER_EMAIL')?.trim().toLowerCase();
  const telegramOn = !!tgToken && !!tgChat && !!tgOwner && user.email?.toLowerCase() === tgOwner;

  let analysed = 0;
  let failed = 0;
  let notified = 0;
  for (const email of batch) {
    try {
      const a = await askModel(email);
      const { error: saveError } = await db.from('email_analyses').upsert(
        {
          email_id: email.id,
          user_id: user.id,
          status: 'completed',
          summary: a.summary,
          importance: a.importance,
          reply_required: a.replyRequired,
          sentiment: a.sentiment,
          failure_reason: null,
          analyzed_at: new Date().toISOString(),
        },
        { onConflict: 'email_id' },
      );
      if (saveError) throw saveError;
      analysed++;

      if (telegramOn && shouldNotify(a, email.received_at)) {
        const from = email.from_name ? `${email.from_name} <${email.from_email}>` : email.from_email;
        // Claim the notification first (only if not sent before), so it can never go out twice.
        const { data: claimed } = await db
          .from('email_analyses')
          .update({ notified_at: new Date().toISOString() })
          .eq('email_id', email.id)
          .is('notified_at', null)
          .select('email_id');
        if (claimed && claimed.length > 0) {
          const text = formatNotification({ from, subject: email.subject }, a, await summaryForTelegram(a.summary));
          const sent = await sendTelegram(tgToken!, tgChat!, text);
          if (sent) notified++;
          else await db.from('email_analyses').update({ notified_at: null }).eq('email_id', email.id);
        }
      }
    } catch (err) {
      if (err instanceof AiUnavailable) {
        return { ok: false, code: 'ai_unavailable', analysed, message: err.message }; // no point trying the rest
      }
      failed++;
      // Keep the failure on record; the original email is untouched and it will be retried.
      await db.from('email_analyses').upsert(
        {
          email_id: email.id,
          user_id: user.id,
          status: 'failed',
          failure_reason: (err instanceof Error ? err.message : 'Unknown error').slice(0, 200),
        },
        { onConflict: 'email_id' },
      );
    }
  }

  return { ok: true, analysed, failed, notified, remaining: Math.max(0, todo.length - analysed - failed) };
}
