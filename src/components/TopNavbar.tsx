import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Bell, Menu, TrendingUp, User, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo, BrandName, BRAND_TAGLINE } from './BrandMark';
import { LanguageSelector } from './ui/LanguageSelector';
import { useLanguage } from '../i18n/LanguageContext';
import CACHED_NEWS from '@/data/cache/news-trending.json';
import { useVoterSessionContext } from '@/voting/contexts/VoterSessionContext';
import { votingClient } from '@/voting/api/votingClient';

const navItems = [
  { label: 'Home', path: '/home' },
  { label: 'Event Impact', path: '/event-impact' },
  { label: 'Heatmaps', path: '/heatmaps' },
  { label: 'Constituencies', path: '/constituency-dashboard' },
  { label: 'Field Intel', path: '/field-feedback' },
  { label: 'Predictions', path: '/sentiment-intelligence' },
  { label: 'Polls', path: '/polls' },
];

type AlertTone = 'high' | 'moderate' | 'info';

type TrendingAlertItem = {
  id: string;
  title: string;
  detail: string;
  tone: AlertTone;
  time: string;
};

const fallbackAlerts: TrendingAlertItem[] = [
  {
    id: '1',
    title: 'East Delhi sentiment spike',
    detail: 'Negative sentiment up 9% in the last 24 hours.',
    tone: 'high',
    time: '5 min ago',
  },
  {
    id: '2',
    title: 'Water issue gaining traction',
    detail: 'South West Delhi complaints crossed 120 mentions today.',
    tone: 'moderate',
    time: '18 min ago',
  },
  {
    id: '3',
    title: 'Party momentum shift',
    detail: 'AAP engagement increased in Central Delhi ward clusters.',
    tone: 'info',
    time: '42 min ago',
  },
  {
    id: '4',
    title: 'Booth-level alert',
    detail: 'Booth 301 showing sustained complaint intensity for 3 days.',
    tone: 'high',
    time: '1 hr ago',
  },
];

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';

const toRelativeTime = (value?: string) => {
  if (!value) return 'now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'now';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const cleanText = (value?: string) => {
  if (!value) return '';
  return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
};

const toAlertTone = (sentiment?: string): AlertTone => {
  if (sentiment === 'negative') return 'high';
  if (sentiment === 'neutral') return 'moderate';
  return 'info';
};

export const TopNavbar = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const voterSession = useVoterSessionContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [trendingAlerts, setTrendingAlerts] = useState<TrendingAlertItem[]>(fallbackAlerts);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const notificationRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showNotifications) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (!notificationRef.current) {
        return;
      }

      const target = event.target as Node;
      if (!notificationRef.current.contains(target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [showNotifications]);

  useEffect(() => {
    if (!showAccountMenu) return undefined;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!accountRef.current) return;
      const target = event.target as Node;
      if (!accountRef.current.contains(target)) {
        setShowAccountMenu(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showAccountMenu]);

  useEffect(() => {
    if (!showNotifications) {
      return;
    }

    const controller = new AbortController();
    const loadAlerts = async () => {
      setAlertsLoading(true);
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/news?limit=24&sort=published_at&order=DESC`,
          { signal: controller.signal }
        );
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const payload = await response.json();
        const articles = Array.isArray(payload?.articles) ? payload.articles : [];

        const mapped: TrendingAlertItem[] = articles
          .filter((article: any) => article?.title)
          .slice(0, 8)
          .map((article: any, idx: number) => {
            const detailText = cleanText(article.excerpt || article.content) || 'New update detected in live monitoring.';
            return {
              id: String(article.id ?? `${article.title}-${idx}`),
              title: cleanText(article.title),
              detail: detailText.slice(0, 120),
              tone: toAlertTone(article.sentiment),
              time: toRelativeTime(article.published_at),
            };
          });

        setTrendingAlerts(mapped.length > 0 ? mapped : fallbackAlerts);
      } catch {
        try {
          const cached = (CACHED_NEWS as any)?.articles;
          if (cached?.length) {
            const mapped: TrendingAlertItem[] = cached
              .filter((a: any) => a?.title)
              .slice(0, 8)
              .map((a: any, idx: number) => ({
                id: String(a.id ?? `cached-${idx}`),
                title: cleanText(a.title),
                detail: (cleanText(a.excerpt || a.content) || 'Cached news update.').slice(0, 120),
                tone: toAlertTone(a.sentiment),
                time: toRelativeTime(a.published_at),
              }));
            setTrendingAlerts(mapped.length > 0 ? mapped : fallbackAlerts);
          } else {
            setTrendingAlerts(fallbackAlerts);
          }
        } catch {
          setTrendingAlerts(fallbackAlerts);
        }
      } finally {
        setAlertsLoading(false);
      }
    };

    loadAlerts();
    return () => controller.abort();
  }, [showNotifications]);

  const navClassName = ({ isActive }: { isActive: boolean }) =>
    [
      'border-b-2 px-1 py-2 text-sm transition-colors',
      isActive
        ? 'border-blue-600 text-blue-600 font-semibold'
        : 'border-transparent text-gray-600 hover:text-blue-600',
    ].join(' ');

  const logoutVoter = async () => {
    await votingClient.logout();
    voterSession.clear();
    setShowAccountMenu(false);
    navigate('/polls', { replace: true });
  };

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45 }}
      className="sticky top-0 z-50 border-b border-[var(--gov-border)] bg-white/95 backdrop-blur"
    >
      <div className="mx-auto flex h-20 w-full max-w-[1400px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-md ring-1 ring-black/5">
            <BrandLogo className="h-full w-full" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] sm:text-base">
              <BrandName size="md" />
            </p>
            <p className="text-xs text-[var(--gov-muted)]">{BRAND_TAGLINE}</p>
          </div>
        </div>

        <nav className="hidden flex-1 items-center justify-center gap-4 lg:flex">
          {navItems.map((item) => (
            <NavLink key={item.path} to={item.path} className={navClassName}>
              {t(item.label)}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={() => setMobileOpen((open) => !open)}
          className="rounded-xl border border-[var(--gov-border)] bg-white p-2.5 text-[var(--gov-navy)] transition hover:shadow-md lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:ml-0">
          {voterSession.isAuthenticated ? (
            <div className="relative" ref={accountRef}>
              <button
                onClick={() => setShowAccountMenu((prev) => !prev)}
                className="rounded-xl border border-[var(--gov-border)] bg-white p-2.5 text-[var(--gov-navy)] transition hover:shadow-md"
                aria-label="Voter account menu"
              >
                <User className="h-5 w-5" />
              </button>

              {showAccountMenu ? (
                <div className="absolute right-0 z-[70] mt-2 w-44 overflow-hidden rounded-xl border border-[var(--gov-border)] bg-white shadow-xl">
                  <Link
                    to="/polls/me"
                    className="block px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    onClick={() => setShowAccountMenu(false)}
                  >
                    My Votes
                  </Link>
                  <button
                    onClick={logoutVoter}
                    className="block w-full px-3 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50"
                  >
                    Logout
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
          <LanguageSelector />
          <div className="relative" ref={notificationRef}>
            <button
              onClick={() => setShowNotifications((prev) => !prev)}
              className="relative rounded-xl border border-[var(--gov-border)] bg-[var(--gov-soft)] p-2.5 text-[var(--gov-navy)] transition hover:-translate-y-0.5 hover:shadow-md"
              aria-label="Open trending alerts"
              aria-expanded={showNotifications}
            >
              <Bell className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--gov-saffron)] px-1 text-[10px] font-semibold text-white">
                {trendingAlerts.length}
              </span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 z-[70] mt-2 w-[350px] overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[var(--gov-border)] bg-[var(--gov-soft)]/50 px-4 py-3">
                  <p className="text-sm font-semibold text-[var(--gov-navy)]">{t('Trending Alerts')}</p>
                  <span className="text-xs font-medium text-[var(--gov-muted)]">{t('Live feed')}</span>
                </div>

                <div className="max-h-[320px] overflow-y-auto px-2 py-2">
                  {alertsLoading && (
                    <div className="px-3 py-2 text-xs text-[var(--gov-muted)]">{t('Loading live alerts...')}</div>
                  )}
                  {trendingAlerts.map((alert) => {
                    const toneClass =
                      alert.tone === 'high'
                        ? 'bg-rose-100 text-rose-700'
                        : alert.tone === 'moderate'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-blue-100 text-blue-700';

                    return (
                      <article
                        key={alert.id}
                        className="mb-1.5 rounded-xl border border-transparent px-3 py-2.5 transition hover:border-[var(--gov-border)] hover:bg-[var(--gov-soft)]/35"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-[var(--gov-navy)]">{alert.title}</p>
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${toneClass}`}>
                            {alert.tone}
                          </span>
                        </div>

                        <p className="mt-1 text-xs leading-relaxed text-[var(--gov-text)]">{alert.detail}</p>

                        <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--gov-muted)]">
                          <span className="inline-flex items-center gap-1">
                            {alert.tone === 'high' ? <AlertTriangle className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
                            {t('Signal update')}
                          </span>
                          <span>{alert.time}</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--gov-border)] bg-white px-4 py-3 lg:hidden">
          <nav className="mx-auto flex w-full max-w-[1400px] flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  [
                    'rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-600 font-semibold'
                      : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600',
                  ].join(' ')
                }
              >
                {t(item.label)}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </motion.header>
  );
};
