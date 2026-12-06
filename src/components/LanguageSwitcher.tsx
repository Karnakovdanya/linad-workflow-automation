import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/LanguageProvider';
import { LANGS } from '../i18n/translations';

/** Shows the current language code; click to open EN / DE / RU, pick one and it closes again. */
export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = LANGS.find((l) => l.code === lang) ?? LANGS[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.langLabel}: ${current.name}`}
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center gap-2 rounded-[9px] border border-edge-2 bg-[#0E121A] px-3 py-[9px] text-[13px] text-ink transition-colors hover:text-white"
      >
        {current.short}
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`text-faint transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t.langLabel}
          className="absolute top-[calc(100%+6px)] right-0 z-30 m-0 min-w-full list-none overflow-hidden rounded-[10px] border border-edge-2 bg-[#0E121A] p-1 shadow-[0_16px_40px_#000000AA]"
        >
          {LANGS.map((l) => {
            const active = l.code === lang;
            return (
              <li key={l.code} role="presentation">
                <button
                  type="button"
                  role="option"
                  lang={l.code}
                  title={l.name}
                  aria-label={l.name}
                  aria-selected={active}
                  onClick={() => {
                    setLang(l.code);
                    setOpen(false);
                  }}
                  className={`block w-full cursor-pointer rounded-[7px] px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#161B26] ${
                    active ? 'bg-[#161B26] text-white' : 'text-muted hover:text-white'
                  }`}
                >
                  {l.short}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
