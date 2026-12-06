import { useI18n } from '../../i18n/LanguageProvider';
import type { AnalysisState } from '../../types/email';

function NoValue() {
  return <span className="text-[13px] text-faint">—</span>;
}

export function ImportanceCell({ analysis }: { analysis: AnalysisState }) {
  const { t } = useI18n();
  if (analysis.status !== 'completed') return <NoValue />;
  const on = analysis.result.importance === 'Important';
  return (
    <span className={`flex items-center gap-2 text-[13px] ${on ? 'text-imp' : 'text-faint'}`}>
      <span className="size-2 rounded-[2px] bg-current" aria-hidden="true" />
      {on ? t.important : t.notImportant}
    </span>
  );
}

export function ReplyCell({ analysis }: { analysis: AnalysisState }) {
  const { t } = useI18n();
  if (analysis.status !== 'completed') return <NoValue />;
  const on = analysis.result.replyRequired === 'Yes';
  return (
    <span className={`text-[13px] font-semibold ${on ? 'text-lav' : 'text-faint'}`}>{on ? t.yes : t.no}</span>
  );
}

/** Positive — green text, Neutral — plain text, Negative — red text. */
export function SentimentCell({ analysis }: { analysis: AnalysisState }) {
  const { t } = useI18n();
  if (analysis.status !== 'completed') return <NoValue />;
  switch (analysis.result.sentiment) {
    case 'Positive':
      return <span className="text-[13px] font-medium text-pos">{t.positive}</span>;
    case 'Negative':
      return <span className="text-[13px] font-medium text-neg">{t.negative}</span>;
    default:
      return <span className="text-[13px] font-medium text-ink">{t.neutral}</span>;
  }
}

export function SummaryText({ analysis }: { analysis: AnalysisState }) {
  const { t } = useI18n();
  if (analysis.status === 'completed') {
    return <span className="text-sm leading-[1.45]">{analysis.result.summary}</span>;
  }
  return (
    <span className="text-sm text-faint italic">
      {analysis.status === 'pending' ? t.analysisPending : t.analysisUnavailable}
    </span>
  );
}
