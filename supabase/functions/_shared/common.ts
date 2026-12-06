import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

export const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'; // read-only, nothing else
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

/** Reads a required secret; fails loudly (and early) if it was never set. */
export function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing function secret: ${name}`);
  return value;
}

/** Server-side client that bypasses RLS. Used only inside these functions. */
export function adminClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false },
  });
}

/** Must match the "Authorized redirect URI" configured in Google Cloud exactly. */
export const redirectUri = () => `${env('SUPABASE_URL')}/functions/v1/gmail-oauth-callback`;

export function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': Deno.env.get('SITE_URL') ?? '',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
}

/**
 * Identifies the signed-in user from the request's access token.
 * (Platform-level JWT checking is switched off for these functions because it does not
 * understand the new publishable/secret API keys, so we verify with Supabase Auth here.)
 */
export async function requireUser(req: Request, db: SupabaseClient): Promise<User | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  return error ? null : data.user;
}
