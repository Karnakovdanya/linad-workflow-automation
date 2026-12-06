import { useI18n } from '../../i18n/LanguageProvider';

export function LoadingState() {
  const { t } = useI18n();
  return (
    <div role="status" aria-live="polite" className="space-y-6 px-[22px] py-6">
      <span className="sr-only">{t.loading}</span>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} aria-hidden="true" className="flex animate-pulse gap-6">
          <div className="h-3 w-1/6 rounded bg-[#161B26]" />
          <div className="h-3 w-2/5 rounded bg-[#161B26]" />
          <div className="h-3 flex-1 rounded bg-[#161B26]" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ text }: { text?: string }) {
  const { t } = useI18n();
  return (
    <div className="px-6 py-16 text-center">
      <p className="m-0 text-sm font-medium">{t.emptyTitle}</p>
      <p className="mt-2 mb-0 text-[13px] text-faint">{text ?? t.emptyText}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="px-6 py-16 text-center">
      <p className="m-0 text-sm font-medium text-neg">{t.errorTitle}</p>
      <p className="mt-2 mb-0 text-[13px] text-faint">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 cursor-pointer rounded-lg border border-edge-2 bg-[#161B26] px-3 py-1.5 text-[13px] hover:text-white"
      >
        {t.retry}
      </button>
    </div>
  );
}
