import { motion } from 'framer-motion';
import { AlertTriangle, Zap, MessageSquare, CheckCircle2, Droplets, Bus, Stethoscope, BookOpen, Users, Trash2 } from 'lucide-react';
import { IssueCard } from './AIInsightsPage';
import { useLanguage } from '../i18n/LanguageContext';

interface SmartIssueCardProps {
  card: IssueCard;
  onAskAI: (card: IssueCard, query?: string) => void;
  index: number;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  'water-supply': <Droplets className="h-6 w-6" />,
  electricity: <Zap className="h-6 w-6" />,
  'public-transport': <Bus className="h-6 w-6" />,
  healthcare: <Stethoscope className="h-6 w-6" />,
  'road-infrastructure': <AlertTriangle className="h-6 w-6" />,
  education: <BookOpen className="h-6 w-6" />,
  unemployment: <Users className="h-6 w-6" />,
  'women-safety': <Users className="h-6 w-6" />,
  'garbage-collection': <Trash2 className="h-6 w-6" />,
};

export const SmartIssueCard = ({
  card,
  onAskAI,
  index,
}: SmartIssueCardProps) => {
  const { t } = useLanguage();
  const getSeverityStyles = (severity: 'critical' | 'warning' | 'medium') => {
    switch (severity) {
      case 'critical':
        return {
          bg: 'from-red-50 to-red-100/50',
          border: 'border-red-200',
          headerBg: 'bg-red-100',
          badge: 'bg-red-100 text-red-700',
          badgeLabel: 'CRITICAL',
          progressColor: 'bg-red-500',
          icon: 'text-red-600',
          button: 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200',
        };
      case 'warning':
        return {
          bg: 'from-amber-50 to-amber-100/50',
          border: 'border-amber-200',
          headerBg: 'bg-amber-100',
          badge: 'bg-amber-100 text-amber-700',
          badgeLabel: 'WARNING',
          progressColor: 'bg-amber-500',
          icon: 'text-amber-600',
          button: 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200',
        };
      case 'medium':
        return {
          bg: 'from-blue-50 to-blue-100/50',
          border: 'border-blue-200',
          headerBg: 'bg-blue-100',
          badge: 'bg-blue-100 text-blue-700',
          badgeLabel: 'MEDIUM',
          progressColor: 'bg-blue-500',
          icon: 'text-blue-600',
          button: 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200',
        };
    }
  };

  const styles = getSeverityStyles(card.severity);
  const icon = ICON_MAP[card.id] || <AlertTriangle className="h-6 w-6" />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className={`group relative w-[350px] min-w-[350px] flex-none overflow-hidden rounded-2xl border ${styles.border} bg-gradient-to-br ${styles.bg} p-6 transition hover:shadow-lg`}
    >
      {/* Accent line at top */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${styles.progressColor}`} />

      <div className="relative space-y-4">
        {/* Header: Title, Badge, Report Count */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            {/* Icon */}
            <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${styles.headerBg}`}>
              <div className={styles.icon}>{icon}</div>
            </div>

            {/* Title and Badge */}
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-[var(--gov-navy)]">
                {card.title}
              </h3>
              <div className="mt-2 flex items-center gap-2">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${styles.badge}`}
                >
                  {styles.badgeLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Report Count Badge - Right Side */}
          <div className="flex-shrink-0 rounded-lg bg-white px-4 py-2 text-right">
            <p className="text-xs font-semibold text-[var(--gov-muted)]">{t('Reports')}</p>
            <p className="text-2xl font-bold text-[var(--gov-navy)]">
              {card.reportCount}
            </p>
          </div>
        </div>

        {/* Insight Section */}
        <div className="mt-6 rounded-xl bg-white/60 p-4 backdrop-blur-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gov-navy)]">
            {t('Insight')}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--gov-text)]">
            {card.insight}
          </p>
        </div>

        {/* Recommendation Section */}
        <div className="mt-4 rounded-xl bg-white/60 p-4 backdrop-blur-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gov-navy)]">
            {t('Recommended Action')}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--gov-text)]">
            {card.recommendation}
          </p>
        </div>

        {/* Affected Areas */}
        {card.affectedAreas.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gov-navy)]">
              {t('Affected Areas')}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {card.affectedAreas.slice(0, 3).map((area, i) => (
                <span
                  key={i}
                  className="inline-block rounded-full bg-white/80 px-3 py-1 text-xs text-[var(--gov-text)]"
                >
                  {area}
                </span>
              ))}
              {card.affectedAreas.length > 3 && (
                <span className="inline-block rounded-full bg-white/80 px-3 py-1 text-xs text-[var(--gov-muted)]">
                  +{card.affectedAreas.length - 3} {t('more')}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex gap-3 pt-2">
          <button
            onClick={() => onAskAI(card)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 font-semibold transition ${styles.button}`}
          >
            <MessageSquare className="h-4 w-4" />
            Ask AI
          </button>
          <button className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--gov-saffron)]/10 px-4 py-3 font-semibold text-[var(--gov-saffron)] transition hover:bg-[var(--gov-saffron)]/20 border border-[var(--gov-saffron)]/20">
            <CheckCircle2 className="h-4 w-4" />
            Take Action
          </button>
        </div>
      </div>
    </motion.div>
  );
};
