import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type AuthMode = 'signup' | 'signin' | 'forgot' | 'newpassword';

export type AuthResult =
  | { ok: true; needsConfirmation: boolean }
  | { ok: false; code: string };

interface Auth {
  /** False when Supabase environment variables are missing. */
  configured: boolean;
  user: User | null;
  /** Which mode the dialog is open in, or null when closed. */
  dialog: AuthMode | null;
  openAuth: (mode: AuthMode) => void;
  closeAuth: () => void;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [dialog, setDialog] = useState<AuthMode | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setUser(data.session?.user ?? null);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      // The reset link in the email signs the person in briefly: ask for the new password.
      if (event === 'PASSWORD_RECOVERY') setDialog('newpassword');
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback<Auth['signUp']>(async (email, password) => {
    if (!supabase) return { ok: false, code: 'not_configured' };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) return { ok: false, code: error.code ?? 'unknown' };
    return { ok: true, needsConfirmation: !data.session };
  }, []);

  const signIn = useCallback<Auth['signIn']>(async (email, password) => {
    if (!supabase) return { ok: false, code: 'not_configured' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, code: error.code ?? 'unknown' };
    return { ok: true, needsConfirmation: false };
  }, []);

  const requestPasswordReset = useCallback<Auth['requestPasswordReset']>(async (email) => {
    if (!supabase) return { ok: false, code: 'not_configured' };
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) return { ok: false, code: error.code ?? 'unknown' };
    return { ok: true, needsConfirmation: false };
  }, []);

  const updatePassword = useCallback<Auth['updatePassword']>(async (password) => {
    if (!supabase) return { ok: false, code: 'not_configured' };
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, code: error.code ?? 'unknown' };
    return { ok: true, needsConfirmation: false };
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, []);

  const value = useMemo<Auth>(
    () => ({
      configured: supabase !== null,
      user,
      dialog,
      openAuth: setDialog,
      closeAuth: () => setDialog(null),
      signUp,
      signIn,
      requestPasswordReset,
      updatePassword,
      signOut,
    }),
    [user, dialog, signUp, signIn, requestPasswordReset, updatePassword, signOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
