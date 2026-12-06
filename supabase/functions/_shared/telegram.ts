// Telegram is used ONLY to notify. Plain text, no formatting, so email content can never inject markup.
import type { Analysis } from './analysis.ts';

const MAX_TEXT = 3500; // Telegram allows 4096; stay well below
const NOTIFY_WITHIN_MS = 48 * 60 * 60 * 1000; // never announce old mail (e.g. on first connect)

/** Notify only for emails that matter: marked Important, or waiting for a reply. */
export function shouldNotify(a: Analysis, receivedAt: string, now = Date.now()): boolean {
  if (a.importance !== 'Important' && a.replyRequired !== 'Yes') return false;
  const t = Date.parse(receivedAt);
  return Number.isFinite(t) && now - t <= NOTIFY_WITHIN_MS;
}

/** `summary` is what goes under the header (the Russian version when available). */
export function formatNotification(e: { from: string; subject: string }, a: Analysis, summary: string = a.summary): string {
  const flags = [
    a.importance === 'Important' ? 'Important' : null,
    a.replyRequired === 'Yes' ? 'Reply required' : null,
    a.sentiment,
  ]
    .filter(Boolean)
    .join(' · ');
  const text = [`New email: ${flags}`, `From: ${e.from}`, `Subject: ${e.subject || '(no subject)'}`, '', summary].join('\n');
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
}

/** Returns true only if Telegram confirmed delivery. Never throws. */
export async function sendTelegram(token: string, chatId: string, text: string): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
    const body = await res.json().catch(() => null);
    return res.ok && body?.ok === true;
  } catch {
    return false;
  }
}
