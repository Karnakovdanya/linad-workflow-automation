import { useAuth } from '../auth/AuthProvider';
import { useI18n } from '../i18n/LanguageProvider';

export function ProductIntro() {
  const { t } = useI18n();
  const { user, openAuth } = useAuth();

  return (
    <section
      id="top"
      className="mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(min(460px,100%),1fr))] items-end gap-6 px-4 pt-10 pb-10 sm:gap-12 sm:px-8 sm:pt-24 sm:pb-14"
    >
      <div className="flex flex-col gap-[22px]">
        <span className="font-mono text-xs tracking-[0.04em] text-[#A08CF0]">
          gmail → ai → supabase → table
        </span>
        <h1 className="m-0 font-display text-[clamp(44px,5.4vw,76px)] leading-none font-semibold tracking-[-0.04em] text-balance">
          {t.heroTitle1}
          <br />
          {t.heroTitle2}
        </h1>
      </div>

      <div className="flex flex-col gap-[22px] pb-1.5">
        <p className="m-0 text-lg leading-[1.6] text-muted text-pretty">{t.heroText}</p>
        <div className="flex flex-wrap gap-3">
          <a
            href="#table"
            className="rounded-[10px] bg-brand px-5 py-[13px] text-[15px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            {t.tryDemo}
          </a>
          {!user && (
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="cursor-pointer rounded-[10px] border border-edge-2 bg-[#0E121A] px-5 py-[13px] text-[15px] text-ink transition-colors hover:text-white"
            >
              {t.createAccount}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
