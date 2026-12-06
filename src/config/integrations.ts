/**
 * Integration status shown in the UI.
 * Phase 1 has no backend, so nothing is connected. These values must only
 * change to 'connected' after a real, server-side verification exists.
 */
export type IntegrationStatus = 'not_configured' | 'connected';

export interface IntegrationInfo {
  key: 'gmail' | 'ai' | 'supabase' | 'telegram';
  label: string;
  status: IntegrationStatus;
}

export const integrations: Record<IntegrationInfo['key'], IntegrationInfo> = {
  gmail: { key: 'gmail', label: 'Gmail', status: 'not_configured' },
  ai: { key: 'ai', label: 'AI Analysis', status: 'not_configured' },
  supabase: { key: 'supabase', label: 'Supabase', status: 'not_configured' },
  telegram: { key: 'telegram', label: 'Telegram', status: 'not_configured' },
};
