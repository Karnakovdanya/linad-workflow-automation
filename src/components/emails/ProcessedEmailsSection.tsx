import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { loadProcessedEmails, loadUserEmails } from '../../data/emailSource';
import { useGmail } from '../../gmail/GmailProvider';
import { useI18n } from '../../i18n/LanguageProvider';
import type { ProcessedEmail } from '../../types/email';
import { EmailsTable } from './EmailsTable';
import { GmailBar } from './GmailBar';
import { EmptyState, ErrorState, LoadingState } from './TableStates';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string | null }
  | { kind: 'ready'; emails: ProcessedEmail[] };

type Filter = 'all' | 'important' | 'reply';

const isImportant = (e: ProcessedEmail) =>
  e.analysis.status === 'completed' && e.analysis.result.importance === 'Important';
const needsReply = (e: ProcessedEmail) =>
  e.analysis.status === 'completed' && e.analysis.result.replyRequired === 'Yes';

export function ProcessedEmailsSection() {
  const { t } = useI18n();
  const { user } = useAuth();
  const gmail = useGmail();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [filter, setFilter] = useState<Filter>('all');

  // Real emails only for a signed-in user whose Gmail is connected. Everyone else sees Demo Mode.
  const live = !!user && gmail.connection?.status === 'connected';
  const waiting = !!user && !gmail.loaded; // don't flash demo data while we find out

  const load = useCallback(() => {
    setState({ kind: 'loading' });
    (live ? loadUserEmails() : loadProcessedEmails())
      .then((emails) => setState({ kind: 'ready', emails }))
      .catch((err: unknown) =>
        setState({ kind: 'error', message: err instanceof Error ? err.message : null }),
      );
  }, [live]);

  useEffect(() => {
    if (!waiting) load();
  }, [load, waiting, gmail.syncVersion]);

  const emails = state.kind === 'ready' ? state.emails : [];
  const counts = useMemo(
    () => ({
      all: emails.length,
      important: emails.filter(isImportant).length,
      reply: emails.filter(needsReply).length,
    }),
    [emails],
  );
  const visible = emails.filter((e) =>
    filter === 'important' ? isImportant(e) : filter === 'reply' ? needsReply(e) : true,
  );

  const chips: { key: Filter; label: string }[] = [
    { key: 'all', label: t.filterAll },
    { key: 'important', label: t.filterImportant },
    { key: 'reply', label: t.filterReply },
  ];

  const columns = [t.colFrom, t.colTo, t.colSummary, t.colFull, t.colImportance, t.colReply, t.colSentiment];
  const showLoading = waiting || state.kind === 'loading';

  return (
    <section id="table" className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 py-16 sm:px-8 lg:py-[120px]">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="m-0 font-display text-[40px] font-semibold tracking-[-0.03em]">{t.tableTitle}</h2>
          {user && <GmailBar />}
        </div>
        {!showLoading && state.kind === 'ready' && (
          <div role="group" aria-label={t.filterAria} className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={filter === c.key}
                onClick={() => setFilter(c.key)}
                className={`cursor-pointer rounded-lg border border-edge-2 px-3 py-[7px] text-[13px] transition-colors ${
                  filter === c.key ? 'bg-[#161B26] text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {c.label} · {counts[c.key]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-edge bg-panel">
        {showLoading && <LoadingState />}
        {!showLoading && state.kind === 'error' && (
          <ErrorState message={state.message ?? t.errorFallback} onRetry={load} />
        )}
        {!showLoading &&
          state.kind === 'ready' &&
          (state.emails.length === 0 ? (
            <EmptyState text={live ? t.liveEmptyText : undefined} />
          ) : visible.length === 0 ? (
            <p className="m-0 px-6 py-12 text-center text-[13px] text-faint">{t.filterEmpty}</p>
          ) : (
            <EmailsTable emails={visible} />
          ))}
      </div>

      <span className="text-xs text-faint">
        {live ? (
          t.liveNote
        ) : (
          <>
            <span className="text-amber">{t.sampleLabel}</span> {t.columnsPrefix} {columns.join(' · ')}.{' '}
            {t.fictionalNote}
          </>
        )}
      </span>
    </section>
  );
}
