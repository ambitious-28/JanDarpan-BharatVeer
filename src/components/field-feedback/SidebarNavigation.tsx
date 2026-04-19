import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  FileText,
  Lightbulb,
  Menu,
  Users,
  TrendingUp,
  LayoutGrid,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export type SectionType = 'overview' | 'leaderboard' | 'issues' | 'insights' | 'report' | 'submissions';

interface SidebarNavigationProps {
  activeSection: SectionType;
  onSectionChange: (section: SectionType) => void;
}

const navItems: Array<{
  id: SectionType;
  label: string;
  icon: typeof LayoutGrid;
  description: string;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid, description: 'Dashboard metrics' },
  { id: 'leaderboard', label: 'Leaderboard', icon: TrendingUp, description: 'Area rankings' },
  { id: 'insights', label: 'AI Insights', icon: Lightbulb, description: 'Smart alerts' },
  { id: 'report', label: 'Report Issue', icon: FileText, description: 'Submit feedback' },
  { id: 'submissions', label: 'Submissions', icon: Users, description: 'Citizen reports' },
];

export const SidebarNavigation = ({
  activeSection,
  onSectionChange,
}: SidebarNavigationProps) => {
  const { t } = useLanguage();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const renderNavItems = (closeMobile?: () => void) => (
    <nav className="flex flex-col gap-1 px-3 py-4">
      <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Sections')}</p>
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSectionChange(item.id);
              closeMobile?.();
            }}
            className={`group flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition ${
              active
                ? 'border-[var(--gov-saffron)]/55 bg-[var(--gov-navy)] text-white shadow-md'
                : 'border-transparent text-[var(--gov-text)] hover:border-[var(--gov-border)] hover:bg-[var(--gov-soft)]/70'
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition ${
                active ? 'bg-white/15 text-[var(--gov-saffron-light)]' : 'bg-[var(--gov-soft)]/90 text-[var(--gov-navy)]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 pt-0.5">
              <span className="flex items-center gap-1 text-sm font-semibold leading-snug">
                {t(item.label)}
                {active ? <ChevronRight className="h-4 w-4 shrink-0 opacity-80" aria-hidden /> : null}
              </span>
              <span
                className={`mt-0.5 block text-[11px] leading-relaxed ${active ? 'text-white/80' : 'text-[var(--gov-muted)]'}`}
              >
                {t(item.description)}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile Toggle */}
      <button
        type="button"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="fixed bottom-6 left-6 z-40 rounded-full bg-[var(--gov-navy)] p-3 text-white shadow-lg lg:hidden"
        aria-label={isMobileOpen ? t('Close menu') : t('Open menu')}
      >
        {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-black/30 lg:hidden"
            onClick={() => setIsMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <motion.aside
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
        className="hidden shrink-0 flex-col border-[var(--gov-border)] bg-white/60 backdrop-blur-xl shadow-[2px_0_28px_-12px_rgba(11,47,91,0.12)] lg:flex lg:w-[19rem] lg:overflow-y-auto lg:border-r"
        aria-label={t('Workspace navigation')}
      >
        <div className="border-b border-[var(--gov-border)] px-5 py-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--gov-muted)]">{t('Field intelligence')}</p>
          <p className="mt-1 text-lg font-semibold tracking-tight text-[var(--gov-navy)]">{t('Ground Issue Hub')}</p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--gov-muted)]">
            {t('Monitor public concerns across constituencies and wards.')}
          </p>
        </div>

        {renderNavItems()}
      </motion.aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.aside
            initial={{ x: -320 }}
            animate={{ x: 0 }}
            exit={{ x: -320 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-[var(--gov-border)] bg-white shadow-lg lg:hidden"
            style={{ width: 'min(19rem, 92vw)' }}
          >
            <div className="border-b border-[var(--gov-border)] px-5 py-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--gov-muted)]">{t('Field intelligence')}</p>
              <p className="mt-1 text-lg font-semibold tracking-tight text-[var(--gov-navy)]">{t('Ground Issue Hub')}</p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--gov-muted)]">
                {t('Monitor public concerns across constituencies and wards.')}
              </p>
            </div>

            {renderNavItems(() => setIsMobileOpen(false))}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
