import { useI18n } from '../../i18n/LanguageProvider';
import { formatDateTime, formatMailbox } from '../../lib/format';
import type { ProcessedEmail } from '../../types/email';

/** The original email, shown unchanged and separate from the AI result in the row above. */
export function EmailDetail({ email, id }: { email: ProcessedEmail; id: string }) {
  const { t, dateLocale } = useI18n();
  return (
    <article id={id} aria-label={t.originalMessage} className="border-b border-rule bg-[#0C0F15] px-[22px] py-6">
      <div className="max-w-3xl">
        <p className="m-0 text-xs font-semibold tracking-[0.08em] text-faint uppercase">{t.originalMessage}</p>
        <h3 className="mt-3 mb-0 text-base font-semibold">{email.subject}</h3>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-faint">{t.fieldFrom}</dt>
          <dd className="m-0 break-all text-muted">{formatMailbox(email.from)}</dd>
          <dt className="text-faint">{t.fieldTo}</dt>
          <dd className="m-0 break-all text-muted">{email.to.map(formatMailbox).join(', ')}</dd>
          <dt className="text-faint">{t.fieldDate}</dt>
          <dd className="m-0 text-muted">
            <time dateTime={email.receivedAt}>{formatDateTime(email.receivedAt, dateLocale)}</time>
          </dd>
        </dl>
        {email.analysis.status === 'failed' && (
          <p className="mt-4 mb-0 text-xs text-neg">{t.analysisFailedNote}</p>
        )}
        <p className="mt-5 mb-0 text-sm leading-7 break-words whitespace-pre-wrap text-muted">{email.body}</p>
      </div>
    </article>
  );
}
