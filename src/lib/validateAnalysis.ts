import type { EmailAnalysis } from '../types/email';

const MAX_SUMMARY_LENGTH = 600;

export type ValidationResult =
  | { ok: true; value: EmailAnalysis }
  | { ok: false; error: string };

/**
 * Validates raw AI output before it is saved.
 * Accepts only { summary, importance, replyRequired, sentiment } with the agreed values.
 */
export function validateAnalysis(raw: unknown): ValidationResult {
  let data: unknown = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return { ok: false, error: 'AI response is not valid JSON.' };
    }
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, error: 'AI response must be a JSON object.' };
  }

  const { summary, importance, replyRequired, sentiment } = data as Record<string, unknown>;

  if (typeof summary !== 'string' || summary.trim().length === 0) {
    return { ok: false, error: '"summary" must be a non-empty string.' };
  }
  if (summary.length > MAX_SUMMARY_LENGTH) {
    return { ok: false, error: `"summary" exceeds ${MAX_SUMMARY_LENGTH} characters.` };
  }
  if (importance !== 'Important' && importance !== 'Not important') {
    return { ok: false, error: '"importance" must be "Important" or "Not important".' };
  }
  if (replyRequired !== 'Yes' && replyRequired !== 'No') {
    return { ok: false, error: '"replyRequired" must be "Yes" or "No".' };
  }
  if (sentiment !== 'Positive' && sentiment !== 'Neutral' && sentiment !== 'Negative') {
    return { ok: false, error: '"sentiment" must be "Positive", "Neutral" or "Negative".' };
  }

  return { ok: true, value: { summary: summary.trim(), importance, replyRequired, sentiment } };
}
