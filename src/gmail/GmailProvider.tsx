import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import type { Dict } from '../i18n/translations';
import { supabase } from '../lib/supabase';

export interface GmailConnection {
  status: 'pending' | 'connected' | 'error' | 'revoked';
  account_label: string | null;
  last_checked_at: string | null;
  last_error: string | null;
}

export interface Notice {
  kind: 'info' | 'error';
  key: keyof Dict;
  n?: number;
}

interface Gmail {
  connection: GmailConnection | null;
  /** True once we know whether the signed-in user has a connection. */
  loaded: boolean;
  syncing: boolean;
  connecting: boolean;
  notice: Notice | null;
  /** Bumped after every successful sync so the table reloads. */
  syncVersion: number;
  connect: () => Promise<void>;
  sync: () => Promise<void>;
}

const Ctx = createContext<Gmail | null>(null);

/** Google sends the browser back to `/?gmail=connected|denied|error`. Read it once, then clean the URL. */
function takeReturnResult(): 'connected' | 'denied' | 'error' | null {
  const url = new URL(window.location.href);
  const value = url.searchParams.get('gmail');
  if (!value) return null;
  url.searchParams.delete('gmail');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  return value === 'connected' || value === 'denied' || value === 'error' ? value : null;
}
const RETURN_RESULT = takeReturnResult(); // evaluated once, at load

/** Tells "the function is not deployed / unreachable" apart from other failures. */
function isUnavailable(error: unknown): boolean {
  const e = error as { name?: string; context?: { status?: number } } | null;
  return e?.name === 'FunctionsFetchError' || e?.context?.status === 404;
}

export function GmailProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [connection, setConnection] = useState<GmailConnection | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(() => {
    if (RETURN_RESULT === 'connected') return { kind: 'info', key: 'gmailConnected' };
    if (RETURN_RESULT === 'denied') return { kind: 'error', key: 'gmailDenied' };
    if (RETURN_RESULT === 'error') return { kind: 'error', key: 'gmailError' };
    return null;
  });
  const autoSynced = useRef<string | null>(null);

  const loadConnection = useCallback(async (): Promise<GmailConnection | null> => {
    if (!supabase || !userId) {
      setConnection(null);
      setLoaded(true);
      return null;
    }
    // RLS guarantees this returns only the signed-in user's own row.
    const { data } = await supabase
      .from('connections')
      .select('status, account_label, last_checked_at, last_error')
      .eq('provider', 'gmail')
      .maybeSingle();
    setConnection((data as GmailConnection | null) ?? null);
    setLoaded(true);
    return (data as GmailConnection | null) ?? null;
  }, [userId]);

  const sync = useCallback(async () => {
    if (!supabase || syncing) return;
    setSyncing(true);
    setNotice(null);
    const { data, error } = await supabase.functions.invoke('gmail-sync');
    if (error || !data) {
      setNotice({ kind: 'error', key: isUnavailable(error) ? 'gmailUnavailable' : 'gmailSyncFailed' });
    } else if (data.ok) {
      setNotice(
        data.inserted > 0
          ? { kind: 'info', key: 'gmailSynced', n: data.inserted }
          : { kind: 'info', key: 'gmailSyncedNone' },
      );
      setSyncVersion((v) => v + 1);
      // Analyse what is still pending, a few emails at a time, refreshing the table as results arrive.
      for (let round = 0; round < 6; round++) {
        const { data: ai, error: aiError } = await supabase.functions.invoke('analyze-emails');
        if (aiError || !ai) {
          if (!isUnavailable(aiError)) setNotice({ kind: 'error', key: 'aiFailed' });
          break;
        }
        if (!ai.ok) {
          if (ai.code === 'ai_not_configured') setNotice({ kind: 'info', key: 'aiNotConfigured' });
          else if (ai.code === 'ai_unavailable') setNotice({ kind: 'error', key: 'aiUnavailable' });
          else setNotice({ kind: 'error', key: 'aiFailed' });
          if (ai.analysed > 0) setSyncVersion((v) => v + 1);
          break;
        }
        if (ai.analysed > 0) setSyncVersion((v) => v + 1);
        if (ai.analysed === 0 || ai.remaining === 0) break;
      }
    } else if (data.code === 'reauth_required') {
      setNotice({ kind: 'error', key: 'gmailExpired' });
    } else {
      setNotice({ kind: 'error', key: 'gmailSyncFailed' });
    }
    setSyncing(false);
    await loadConnection();
  }, [syncing, loadConnection]);

  const connect = useCallback(async () => {
    if (!supabase || connecting) return;
    setConnecting(true);
    setNotice(null);
    const { data, error } = await supabase.functions.invoke('gmail-oauth-start');
    const url: unknown = data?.url;
    // Only ever navigate to Google's own sign-in page.
    if (error || !data?.ok || typeof url !== 'string' || !url.startsWith('https://accounts.google.com/')) {
      setNotice({ kind: 'error', key: isUnavailable(error) ? 'gmailUnavailable' : 'gmailError' });
      setConnecting(false);
      return;
    }
    window.location.assign(url);
  }, [connecting]);

  // Load the connection whenever the signed-in user changes.
  useEffect(() => {
    setLoaded(false);
    setConnection(null);
    if (!userId) {
      setLoaded(true);
      return;
    }
    void loadConnection();
  }, [userId, loadConnection]);

  // Sync once per signed-in session as soon as we know Gmail is connected.
  useEffect(() => {
    if (connection?.status === 'connected' && userId && autoSynced.current !== userId) {
      autoSynced.current = userId;
      void sync();
    }
  }, [connection?.status, userId, sync]);

  const value = useMemo<Gmail>(
    () => ({ connection, loaded, syncing, connecting, notice, syncVersion, connect, sync }),
    [connection, loaded, syncing, connecting, notice, syncVersion, connect, sync],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGmail(): Gmail {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useGmail must be used inside <GmailProvider>');
  return ctx;
}
