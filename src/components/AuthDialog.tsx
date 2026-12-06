import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth, type AuthMode } from '../auth/AuthProvider';
import { useI18n } from '../i18n/LanguageProvider';
import type { Dict } from '../i18n/translations';

const MIN_PASSWORD = 8;

const ERROR_KEYS: Record<string, keyof Dict> = {
  invalid_credentials: 'authErrInvalid',
  email_not_confirmed: 'authErrNotConfirmed',
  weak_password: 'authErrWeak',
  over_request_rate_limit: 'authErrRate',
  over_email_send_rate_limit: 'authErrRate',
  signup_disabled: 'authErrSignupOff',
  email_provider_disabled: 'authErrSignupOff',
};

const inputClass =
  'rounded-lg border border-edge-2 bg-panel px-3 py-2.5 text-sm text-ink outline-none focus:border-brand';

/** Minimal sign-up / sign-in / password-reset window. Passwords go straight to Supabase Auth; LINAD never stores them. */
export function AuthDialog() {
  const { dialog, closeAuth } = useAuth();
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (dialog && !el.open) el.showModal();
    if (!dialog && el.open) el.close();
  }, [dialog]);

  return (
    <dialog
      ref={ref}
      aria-label={t.authCreateTitle}
      onClose={closeAuth}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuth(); // click on the backdrop
      }}
      className="m-auto w-[min(400px,calc(100%-32px))] rounded-2xl border border-edge-2 bg-[#0E121A] p-0 text-ink shadow-[0_24px_80px_#000000CC] backdrop:bg-black/70"
    >
      {dialog && <AuthForm initialMode={dialog} />}
    </dialog>
  );
}

function AuthForm({ initialMode }: { initialMode: AuthMode }) {
  const { configured, signUp, signIn, requestPasswordReset, updatePassword, closeAuth } = useAuth();
  const { t } = useI18n();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkInbox, setCheckInbox] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const isSignUp = mode === 'signup';
  const isForgot = mode === 'forgot';
  const isNewPassword = mode === 'newpassword';

  const title = isSignUp
    ? t.authCreateTitle
    : isForgot
      ? t.authForgotTitle
      : isNewPassword
        ? t.authNewTitle
        : t.authSignInTitle;
  const submitLabel = isSignUp
    ? t.createAccount
    : isForgot
      ? t.authForgotSubmit
      : isNewPassword
        ? t.authNewSubmit
        : t.authSignInSubmit;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);

    if (isForgot) {
      const result = await requestPasswordReset(email.trim());
      setBusy(false);
      if (!result.ok) {
        setError(t[ERROR_KEYS[result.code] ?? 'authErrGeneric']);
        return;
      }
      setResetSent(true);
      return;
    }

    if (isNewPassword) {
      const result = await updatePassword(password);
      setBusy(false);
      setPassword('');
      if (!result.ok) {
        setError(t[ERROR_KEYS[result.code] ?? 'authErrGeneric']);
        return;
      }
      closeAuth();
      return;
    }

    const result = isSignUp ? await signUp(email.trim(), password) : await signIn(email.trim(), password);
    setBusy(false);
    if (!result.ok) {
      const key = ERROR_KEYS[result.code];
      setError(t[key ?? 'authErrGeneric']);
      return;
    }
    setPassword('');
    if (result.needsConfirmation) setCheckInbox(true);
    else closeAuth();
  };

  const switchTo = (next: AuthMode) => {
    setMode(next);
    setError(null);
  };

  return (
    <div className="p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 className="m-0 font-display text-xl font-semibold tracking-[-0.02em]">{title}</h2>
        <button
          type="button"
          onClick={closeAuth}
          aria-label={t.authClose}
          className="-mt-1 -mr-1 cursor-pointer rounded-md p-1.5 text-faint transition-colors hover:text-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      {!configured ? (
        <p role="status" className="m-0 text-sm leading-relaxed text-amber">
          {t.authNotConfigured}
        </p>
      ) : checkInbox ? (
        <p role="status" className="m-0 text-sm leading-relaxed text-muted">
          {t.authCheckInbox}
        </p>
      ) : resetSent ? (
        <p role="status" className="m-0 text-sm leading-relaxed text-muted">
          {t.authForgotSent}
        </p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          {!isNewPassword && (
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              {t.authEmail}
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </label>
          )}
          {!isForgot && (
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              {isNewPassword ? t.authNewPassword : t.authPassword}
              <input
                type="password"
                required
                minLength={MIN_PASSWORD}
                autoComplete={isSignUp || isNewPassword ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
              {(isSignUp || isNewPassword) && <span className="text-xs text-faint">{t.authPasswordHint}</span>}
            </label>
          )}

          {error && (
            <p role="alert" className="m-0 text-[13px] text-neg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[10px] bg-brand px-5 py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? t.authBusy : submitLabel}
          </button>

          {mode === 'signin' && (
            <button
              type="button"
              onClick={() => switchTo('forgot')}
              className="cursor-pointer self-center text-[13px] text-lav hover:underline"
            >
              {t.authForgotLink}
            </button>
          )}

          {!isNewPassword && (
            <p className="m-0 text-center text-[13px] text-faint">
              {isSignUp ? t.authHaveAccount : isForgot ? t.authBackPrefix : t.authNoAccount}{' '}
              <button
                type="button"
                onClick={() => switchTo(isSignUp || isForgot ? 'signin' : 'signup')}
                className="cursor-pointer text-lav hover:underline"
              >
                {isSignUp || isForgot ? t.authSignInSubmit : t.createAccount}
              </button>
            </p>
          )}
          {isSignUp && (
            <p className="m-0 border-t border-rule pt-4 text-xs leading-relaxed text-faint">{t.authTestingNote}</p>
          )}
        </form>
      )}
    </div>
  );
}
