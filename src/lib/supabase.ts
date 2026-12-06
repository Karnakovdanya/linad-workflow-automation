import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/**
 * Browser client. Uses only the publishable key (safe for the browser; data is protected by
 * Row Level Security). It is null when the environment is not configured — the UI then
 * shows an honest "not configured" state instead of pretending to work.
 */
export const supabase: SupabaseClient | null =
  url && publishableKey ? createClient(url, publishableKey) : null;
