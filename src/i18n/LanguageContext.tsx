import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_LANGUAGE } from './languages';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
const STORAGE_LANG_KEY = 'app-language';
const BATCH_DELAY_MS = 250;

// ---------------------------------------------------------------------------
// Context shape
// ---------------------------------------------------------------------------

interface LanguageContextValue {
  currentLanguage: string;
  setLanguage: (lang: string) => void;
  /** Translate a single English string. Returns the translation if available,
   *  otherwise returns the original text and queues it for batch fetching. */
  t: (text: string) => string;
  isTranslating: boolean;
}

const LanguageCtx = createContext<LanguageContextValue | null>(null);

export function useLanguage() {
  const ctx = useContext(LanguageCtx);
  if (!ctx) throw new Error('useLanguage must be used within <LanguageProvider>');
  return ctx;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [currentLanguage, setCurrentLanguage] = useState<string>(
    () => localStorage.getItem(STORAGE_LANG_KEY) || DEFAULT_LANGUAGE,
  );

  // Translation map: sourceText → translatedText (for current language only)
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isTranslating, setIsTranslating] = useState(false);

  // Pending texts that need translation (accumulated between renders)
  const pendingRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // -----------------------------------------------------------------------
  // Load from localStorage cache when language changes
  // -----------------------------------------------------------------------
  useEffect(() => {
    localStorage.setItem(STORAGE_LANG_KEY, currentLanguage);

    // RTL for Urdu
    document.documentElement.dir = currentLanguage === 'ur-IN' ? 'rtl' : 'ltr';

    if (currentLanguage === DEFAULT_LANGUAGE) {
      setTranslations({});
      return;
    }

    // Try localStorage cache first for instant display
    try {
      const cached = localStorage.getItem(`translations-${currentLanguage}`);
      if (cached) {
        setTranslations(JSON.parse(cached));
      } else {
        setTranslations({});
      }
    } catch {
      setTranslations({});
    }
  }, [currentLanguage]);

  // -----------------------------------------------------------------------
  // Persist translations to localStorage whenever they change
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (currentLanguage === DEFAULT_LANGUAGE) return;
    if (Object.keys(translations).length === 0) return;

    try {
      localStorage.setItem(
        `translations-${currentLanguage}`,
        JSON.stringify(translations),
      );
    } catch {
      // localStorage full — ignore
    }
  }, [translations, currentLanguage]);

  // -----------------------------------------------------------------------
  // Flush pending translations to the backend in one batch
  // -----------------------------------------------------------------------
  const flushPending = useCallback(() => {
    if (pendingRef.current.size === 0) return;
    if (currentLanguage === DEFAULT_LANGUAGE) return;

    const texts = [...pendingRef.current];
    pendingRef.current.clear();

    // Abort any previous in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsTranslating(true);

    fetch(`${API_BASE}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts, targetLang: currentLanguage }),
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        const incoming: Record<string, string> = data.translations || {};
        setTranslations((prev) => ({ ...prev, ...incoming }));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('[i18n] Translation fetch failed:', err.message);
        }
      })
      .finally(() => {
        setIsTranslating(false);
      });
  }, [currentLanguage]);

  // -----------------------------------------------------------------------
  // Schedule a debounced flush whenever new texts are queued
  // -----------------------------------------------------------------------
  const scheduleFlush = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flushPending, BATCH_DELAY_MS);
  }, [flushPending]);

  // -----------------------------------------------------------------------
  // The t() function — translate a single string
  // -----------------------------------------------------------------------
  const t = useCallback(
    (text: string): string => {
      if (!text) return text;
      if (currentLanguage === DEFAULT_LANGUAGE) return text;

      // Already have it?
      if (translations[text] !== undefined) return translations[text];

      // Queue for batch translation
      if (!pendingRef.current.has(text)) {
        pendingRef.current.add(text);
        scheduleFlush();
      }

      // Return English until translation arrives
      return text;
    },
    [currentLanguage, translations, scheduleFlush],
  );

  // -----------------------------------------------------------------------
  // Language setter
  // -----------------------------------------------------------------------
  const setLanguage = useCallback((lang: string) => {
    pendingRef.current.clear();
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();
    setCurrentLanguage(lang);
  }, []);

  return (
    <LanguageCtx.Provider value={{ currentLanguage, setLanguage, t, isTranslating }}>
      {children}
    </LanguageCtx.Provider>
  );
}
