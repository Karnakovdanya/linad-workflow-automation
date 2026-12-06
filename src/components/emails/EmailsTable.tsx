import { useState } from 'react';
import { useI18n } from '../../i18n/LanguageProvider';
import { formatMailbox } from '../../lib/format';
import type { Mailbox, ProcessedEmail } from '../../types/email';
import { ImportanceCell, ReplyCell, SentimentCell, SummaryText } from './Badges';
import { EmailDetail } from './EmailDetail';

// From · To · Summary · Full Message · Importance · Reply Required · Sentiment
// Narrow screens: each email is a card with labelled fields. Wide screens (1180px+): the seven-column table.
const GRID =
  'grid grid-cols-3 items-start gap-x-3.5 gap-y-3 min-[1180px]:grid-cols-[190px_120px_minmax(220px,1fr)_140px_130px_80px_96px] min-[1180px]:items-center min-[1180px]:gap-y-0';

export function EmailsTable({ emails }: { emails: ProcessedEmail[] }) {
  const { t } = useI18n();
  const [openId, setOpenId] = useState<string | null>(null);

  const headers = [t.colFrom, t.colTo, t.colSummary, t.colFull, t.colImportance, t.colReply, t.colSentiment];

  return (
    <div role="table" aria-label={t.tableTitle} className="min-[1180px]:min-w-[1104px]">
      {/* Column names for assistive technology; the visual design has no header row. */}
      <div role="row" className="sr-only">
        {headers.map((h) => (
          <span key={h} role="columnheader">
            {h}
          </span>
        ))}
      </div>

      {emails.map((email) => {
        const open = openId === email.id;
        const detailId = `email-detail-${email.id}`;
        return (
          <div key={email.id} role="rowgroup">
            <div role="row" className={`${GRID} border-b border-rule px-4 py-[18px] min-[1180px]:px-[22px]`}>
              <div role="cell" className="col-span-3 flex min-w-0 flex-col gap-[3px] min-[1180px]:col-span-1">
                <span className="truncate text-sm font-semibold">{email.from.name || email.from.email}</span>
                {email.from.name && <span className="truncate text-xs text-faint">{email.from.email}</span>}
              </div>
              <div role="cell" className="col-span-3 flex min-w-0 items-baseline gap-2 min-[1180px]:col-span-1 min-[1180px]:block">
                <Label text={t.colTo} inline />
                <Recipients list={email.to} />
              </div>
              <div role="cell" className="col-span-3 min-[1180px]:col-span-1">
                <SummaryText analysis={email.analysis} />
              </div>
              <div role="cell" className="order-last col-span-3 min-[1180px]:order-none min-[1180px]:col-span-1">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : email.id)}
                  aria-expanded={open}
                  aria-controls={detailId}
                  className="flex cursor-pointer items-center gap-1.5 text-[13px] text-lav hover:underline"
                >
                  {open ? t.hideOriginal : t.readOriginal}
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                    className={open ? 'rotate-90' : ''}
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
              <div role="cell">
                <Label text={t.colImportance} />
                <ImportanceCell analysis={email.analysis} />
              </div>
              <div role="cell">
                <Label text={t.colReply} />
                <ReplyCell analysis={email.analysis} />
              </div>
              <div role="cell">
                <Label text={t.colSentiment} />
                <SentimentCell analysis={email.analysis} />
              </div>
            </div>
            {open && <EmailDetail email={email} id={detailId} />}
          </div>
        );
      })}
    </div>
  );
}

/** Field name shown only in the card layout (the wide table has its own column headers for screen readers). */
function Label({ text, inline }: { text: string; inline?: boolean }) {
  return (
    <span aria-hidden="true" className={`text-[11px] text-faint uppercase min-[1180px]:hidden ${inline ? 'flex-none' : 'mb-1 block'}`}>
      {text}
    </span>
  );
}

function Recipients({ list }: { list: Mailbox[] }) {
  const [first, ...rest] = list;
  if (!first) return <span className="text-sm text-faint">—</span>;
  return (
    <span
      className="block truncate text-sm text-muted"
      title={list.map(formatMailbox).join(', ')}
    >
      {first.name || first.email}
      {rest.length > 0 && <span className="text-faint"> +{rest.length}</span>}
    </span>
  );
}
