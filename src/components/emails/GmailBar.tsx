import { useState } from 'react';
import { useGmail } from '../../gmail/GmailProvider';
import { useI18n } from '../../i18n/LanguageProvider';
import { formatDateTime } from '../../lib/format';

const action = 'cursor-pointer text-lav hover:underline disabled:cursor-wait disabled:opacity-60';

/** Gmail status and the one action that fits it. Shown only to signed-in users. */
export function GmailBar() {
  const { t, dateLocale } = useI18n();
  const g = useGmail();
  const [explain, setExplain] = useState(false);
  if (!g.loaded) return null;

  const c = g.connection;
  const connected = c?.status === 'connected';
  const needsReconnect = c?.status === 'revoked' || c?.status === 'error';
  // First-time connect: explain the Testing-mode limit before sending the visitor to Google.
  const firstTime = !c;

  return (
    <div className="mt-3 flex flex-col gap-1.5 text-[13px]">
      <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
        {connected ? (
          <>
            <span>
              {t.gmailConnectedAs.replace('{email}', c.account_label ?? '')}
              {c.last_checked_at &&
                ` · ${t.gmailLastChecked.replace('{time}', formatDateTime(c.last_checked_at, dateLocale))}`}
            </span>
            <button type="button" onClick={g.sync} disabled={g.syncing} className={action}>
              {g.syncing ? t.gmailSyncing : t.gmailSync}
            </button>
          </>
        ) : (
          <>
            <span>{needsReconnect ? t.gmailExpired : t.gmailNotConnected}</span>
            <button
              type="button"
              onClick={firstTime ? () => setExplain(true) : g.connect}
              disabled={g.connecting}
              className={action}
            >
              {g.connecting ? t.gmailConnecting : needsReconnect ? t.gmailReconnect : t.gmailConnect}
            </button>
          </>
        )}
      </p>

      {explain && !connected && (
        <div role="dialog" aria-label={t.gmailTestingTitle} className="mt-2 max-w-xl rounded-xl border border-edge-2 bg-card p-4">
          <p className="m-0 text-sm font-semibold text-ink">{t.gmailTestingTitle}</p>
          <p className="mt-2 mb-0 text-[13px] leading-relaxed text-muted">{t.gmailTestingText}</p>
          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              onClick={g.connect}
              disabled={g.connecting}
              className="cursor-pointer rounded-lg bg-brand px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
            >
              {g.connecting ? t.gmailConnecting : t.gmailContinue}
            </button>
            <button type="button" onClick={() => setExplain(false)} className="cursor-pointer text-faint hover:text-ink">
              {t.gmailCancel}
            </button>
          </div>
        </div>
      )}

      {g.notice && (
        <p role="status" className={`m-0 ${g.notice.kind === 'error' ? 'text-neg' : 'text-faint'}`}>
          {t[g.notice.key].replace('{n}', String(g.notice.n ?? ''))}
        </p>
      )}
    </div>
  );
}
