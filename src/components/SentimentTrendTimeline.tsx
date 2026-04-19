import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

type TimelineSentiment = 'Positive' | 'Neutral' | 'Negative';

export interface SentimentTimelinePoint {
  period: string;
  dominantSentiment: TimelineSentiment;
  keyIssue: string;
  trendDirection: string;
}

interface SentimentTrendTimelineProps {
  points: SentimentTimelinePoint[];
  issueLabel?: string;
}

const dotColorClass: Record<TimelineSentiment, string> = {
  Positive: 'bg-green-500 border-green-600',
  Neutral: 'bg-yellow-500 border-yellow-600',
  Negative: 'bg-red-500 border-red-600',
};

export const SentimentTrendTimeline = ({ points, issueLabel }: SentimentTrendTimelineProps) => {
  const { t } = useLanguage();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [lockedIndex, setLockedIndex] = useState<number | null>(null);

  const activeIndex = lockedIndex ?? hoveredIndex ?? 0;
  const activePoint = useMemo(() => points[activeIndex] ?? null, [activeIndex, points]);

  const onDotClick = (index: number) => {
    setLockedIndex((current) => (current === index ? null : index));
  };

  return (
    <div className="rounded-xl border border-[var(--gov-border)] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[var(--gov-navy)]">{t('Interactive Sentiment Timeline')}</h2>
        {issueLabel && <span className="rounded-full bg-[var(--gov-soft)] px-2.5 py-1 text-xs text-[var(--gov-text)]">{t('Issue')}: {issueLabel}</span>}
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="relative mx-auto min-w-[720px] px-2 pt-8 sm:min-w-[860px]">
          <div className="absolute left-2 right-2 top-[52px] h-0.5 bg-slate-200" />

          <div className="relative z-10 flex items-start justify-between gap-2">
            {points.map((point, index) => {
              const isActive = index === activeIndex;
              const isLocked = index === lockedIndex;

              return (
                <button
                  key={`${point.period}-${index}`}
                  type="button"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => onDotClick(index)}
                  className="group flex min-w-[54px] flex-col items-center text-center"
                  aria-label={`${point.period}: ${point.dominantSentiment}`}
                >
                  <span className="mb-2 text-xs font-medium text-[var(--gov-muted)]">{point.period}</span>
                  <span
                    className={`h-4 w-4 rounded-full border-2 transition-all ${dotColorClass[point.dominantSentiment]} ${
                      isActive ? 'scale-125 ring-4 ring-orange-100' : 'scale-100 group-hover:scale-110'
                    } ${isLocked ? 'ring-4 ring-blue-100' : ''}`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activePoint && (
        <div className="mt-5 rounded-lg border border-[var(--gov-border)] bg-[var(--gov-soft)] p-4">
          <p className="text-sm font-semibold text-[var(--gov-navy)]">{activePoint.period}</p>
          <p className="mt-2 text-sm text-[var(--gov-text)]">
            {t('Dominant Sentiment')}: <span className="font-semibold">{t(activePoint.dominantSentiment)}</span>
          </p>
          <p className="mt-1 text-sm text-[var(--gov-text)]">
            {t('Issue')}: <span className="font-semibold">{activePoint.keyIssue}</span>
          </p>
          <p className="mt-1 text-sm text-[var(--gov-text)]">
            {t('Trend')}: <span className="font-semibold">{activePoint.trendDirection}</span>
          </p>
          {lockedIndex !== null && <p className="mt-2 text-xs text-[var(--gov-muted)]">{t('Click the active dot again to unlock.')}</p>}
        </div>
      )}
    </div>
  );
};
