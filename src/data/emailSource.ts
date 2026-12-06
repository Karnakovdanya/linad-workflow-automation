import { validateAnalysis } from '../lib/validateAnalysis';
import { supabase } from '../lib/supabase';
import type { AnalysisState, Mailbox, ProcessedEmail } from '../types/email';

/** Demo Mode: fictional sample emails only. Never touches the database. */
export async function loadProcessedEmails(): Promise<ProcessedEmail[]> {
  const { demoEmails } = await import('./demoEmails');
  return [...demoEmails].sort(
    (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime(),
  );
}

interface EmailRowDb {
  id: string;
  provider_message_id: string;
  from_name: string;
  from_email: string;
  to_recipients: unknown;
  subject: string;
  received_at: string;
  body: string;
}

interface AnalysisRowDb {
  email_id: string;
  status: 'pending' | 'completed' | 'failed';
  summary: string | null;
  importance: string | null;
  reply_required: string | null;
  sentiment: string | null;
  failure_reason: string | null;
}

function toMailboxes(value: unknown): Mailbox[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((m): m is Mailbox => typeof m?.email === 'string')
    .map((m) => ({ name: typeof m.name === 'string' ? m.name : '', email: m.email }));
}

/** An email with no (or an invalid) AI result is shown as pending — nothing is invented. */
function toAnalysis(row: AnalysisRowDb | undefined): AnalysisState {
  if (!row || row.status === 'pending') return { status: 'pending' };
  if (row.status === 'failed') {
    return { status: 'failed', reason: row.failure_reason ?? 'Analysis failed.' };
  }
  const checked = validateAnalysis({
    summary: row.summary,
    importance: row.importance,
    replyRequired: row.reply_required,
    sentiment: row.sentiment,
  });
  return checked.ok ? { status: 'completed', result: checked.value } : { status: 'pending' };
}

/** The signed-in user's own emails (Row Level Security limits the query to their rows). */
export async function loadUserEmails(): Promise<ProcessedEmail[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: emails, error } = await supabase
    .from('emails')
    .select('id, provider_message_id, from_name, from_email, to_recipients, subject, received_at, body')
    .order('received_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  const rows = (emails ?? []) as EmailRowDb[];
  if (rows.length === 0) return [];

  const { data: analyses, error: analysisError } = await supabase
    .from('email_analyses')
    .select('email_id, status, summary, importance, reply_required, sentiment, failure_reason')
    .in('email_id', rows.map((r) => r.id));
  if (analysisError) throw new Error(analysisError.message);
  const byEmail = new Map((analyses as AnalysisRowDb[] | null ?? []).map((a) => [a.email_id, a]));

  return rows.map((r) => ({
    id: r.id,
    providerMessageId: r.provider_message_id,
    from: { name: r.from_name, email: r.from_email },
    to: toMailboxes(r.to_recipients),
    subject: r.subject,
    receivedAt: r.received_at,
    body: r.body,
    analysis: toAnalysis(byEmail.get(r.id)),
  }));
}
