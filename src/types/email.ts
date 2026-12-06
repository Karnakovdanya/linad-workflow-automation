export type Importance = 'Important' | 'Not important';
export type ReplyRequired = 'Yes' | 'No';
export type Sentiment = 'Positive' | 'Neutral' | 'Negative';

export interface Mailbox {
  name: string;
  email: string;
}

/** The only four things the AI is allowed to return. */
export interface EmailAnalysis {
  summary: string;
  importance: Importance;
  replyRequired: ReplyRequired;
  sentiment: Sentiment;
}

/**
 * The AI result is stored separately from the original email.
 * If analysis failed or has not run yet, the original is still kept and shown;
 * nothing is invented in its place.
 */
export type AnalysisState =
  | { status: 'completed'; result: EmailAnalysis }
  | { status: 'pending' }
  | { status: 'failed'; reason: string };

export interface ProcessedEmail {
  /** Internal record id. */
  id: string;
  /** Provider (Gmail) message id — used for deduplication. */
  providerMessageId: string;
  from: Mailbox;
  to: Mailbox[];
  subject: string;
  receivedAt: string; // ISO 8601
  /** Original message text, preserved unchanged. */
  body: string;
  analysis: AnalysisState;
}
