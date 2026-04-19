import { useEffect, useRef, useState } from 'react';
import { Globe, Loader2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { supportedLanguages } from '../../i18n/languages';

export const LanguageSelector = () => {
  const { currentLanguage, setLanguage, isTranslating } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  const current = supportedLanguages.find((l) => l.code === currentLanguage);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-[var(--gov-soft)] px-2.5 py-2.5 text-[var(--gov-navy)] transition hover:-translate-y-0.5 hover:shadow-md"
        aria-label="Select language"
        aria-expanded={open}
      >
        {isTranslating ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Globe className="h-4 w-4" />
        )}
        <span className="hidden text-xs font-medium sm:inline">
          {current?.nativeName || 'English'}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 z-[70] mt-2 w-[260px] overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-white shadow-xl">
          <div className="border-b border-[var(--gov-border)] bg-[var(--gov-soft)]/50 px-4 py-2.5">
            <p className="text-sm font-semibold text-[var(--gov-navy)]">Select Language</p>
          </div>

          <div className="max-h-[360px] overflow-y-auto py-1">
            {supportedLanguages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  setLanguage(lang.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm transition hover:bg-[var(--gov-soft)]/50 ${
                  lang.code === currentLanguage
                    ? 'bg-blue-50 font-semibold text-blue-600'
                    : 'text-[var(--gov-text)]'
                }`}
              >
                <span>{lang.nativeName}</span>
                <span className="text-xs text-[var(--gov-muted)]">{lang.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
