import { useAuth } from '../auth/AuthProvider';
import { useI18n } from '../i18n/LanguageProvider';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';

export function Header() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  return (
    <header className="border-b border-[#1A1F2C80]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:gap-5 sm:px-8 sm:py-5">
        <a href="#top" className="flex items-center gap-2.5 font-display text-[17px] font-semibold text-white">
          <Logo />
          LINAD Workflow
        </a>
        {/* Phones: one tidy row (logo + language). The hero's "Try the demo" covers the hidden links. */}
        <nav className="hidden flex-wrap gap-[26px] text-sm md:flex">
          <a href="#canvas" className="text-muted transition-colors hover:text-white">
            {t.navPipeline}
          </a>
          <a href="#table" className="text-muted transition-colors hover:text-white">
            {t.navEmails}
          </a>
        </nav>
        <div className="flex items-center gap-3">
          {user && (
            <>
              <button
                type="button"
                onClick={signOut}
                className="cursor-pointer text-[13px] text-faint transition-colors hover:text-white"
              >
                {t.authSignOut}
              </button>
            </>
          )}
          <LanguageSwitcher />
          <a
            href="#table"
            className="hidden sm:inline-block rounded-[9px] border border-edge-2 bg-[#0E121A] px-3.5 py-[9px] text-[13px] text-ink transition-colors hover:text-white"
          >
            {t.openDemo}
          </a>
        </div>
      </div>
    </header>
  );
}
