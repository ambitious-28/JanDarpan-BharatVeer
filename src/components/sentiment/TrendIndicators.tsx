import type { ReactNode } from 'react';
import { TrendingUp, TrendingDown, Minus, Activity } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface TrendData {
  direction: 'positive' | 'negative' | 'stable';
  velocity: string;
  weekly_change: string;
  daily_change: string;
}

interface VolatilityData {
  level: 'low' | 'medium' | 'high';
  value: string;
  std_dev: string;
}

interface ForecastPoint {
  day: number;
  date: string;
  predicted: number;
  confidence: number;
}

interface PredictionSummaryNarrativeProps {
  currentScore: number;
  forecasts: ForecastPoint[];
}

/** Point-wise summary below Current Sentiment Analysis — simple non-technical copy */
export function PredictionSummaryNarrative({ currentScore, forecasts }: PredictionSummaryNarrativeProps) {
  const { t } = useLanguage();
  const sorted = [...forecasts].sort((a, b) => a.day - b.day);
  const forecast7d =
    forecasts.find((f) => f.day === 7) ?? (sorted.length >= 2 ? sorted[Math.floor(sorted.length / 2)] : sorted[0]);
  const forecast14d = forecasts.find((f) => f.day === 14) ?? sorted[sorted.length - 1];
  const safeBase = Math.abs(currentScore) < 1 ? 1 : currentScore;

  const pct = (pred: number) =>
    (((pred - currentScore) / safeBase) * 100).toFixed(1);

  if (!sorted.length) return null;
  const sameHorizon = forecast7d && forecast14d && forecast7d.day === forecast14d.day;

  const Bullet = ({ children }: { children: ReactNode }) => (
    <li className="flex gap-3.5">
      <span
        className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500 ring-4 ring-indigo-500/15"
        aria-hidden
      />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  );

  return (
    <div className="mt-8 w-full max-w-3xl">
      <h4 className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--gov-navy)] sm:text-base">
        {t('What this means')}
      </h4>
      <ul className="mt-4 list-none space-y-4 text-base leading-relaxed text-[var(--gov-text)] sm:text-lg sm:leading-relaxed">
        <Bullet>
          <span className="font-medium text-[var(--gov-navy)]">{t('Current public mood score')}: </span>
          <span className="text-xl font-bold tabular-nums text-[var(--gov-navy)] sm:text-2xl">{currentScore}</span>
        </Bullet>

        {sameHorizon && forecast7d ? (
          <Bullet>
            <span>
                  {t('Next expected checkpoint')}:{' '}
              <span className="font-bold tabular-nums text-[var(--gov-navy)]">{forecast7d.predicted}</span>
              {' '}
              {t('after')} {forecast7d.day} {forecast7d.day === 1 ? t('day') : t('days')} —{' '}
              <span className="text-[var(--gov-muted)]">
                    {pct(forecast7d.predicted)}% {t('compared to today')} · {forecast7d.confidence}% {t('confidence level')}
              </span>
            </span>
          </Bullet>
        ) : (
          <>
            {forecast7d && (
              <Bullet>
                <span>
                  {t('In about 1 week: expected score')}{' '}
                  <span className="font-bold tabular-nums text-[var(--gov-navy)]">{forecast7d.predicted}</span>
                  {' '}
                  <span className="text-[var(--gov-muted)]">
                    ({pct(forecast7d.predicted)}% {t('compared to today')} · {forecast7d.confidence}% {t('confidence level')})
                  </span>
                </span>
              </Bullet>
            )}
            {forecast14d && !sameHorizon && (
              <Bullet>
                <span>
                  {forecast7d ? t('By the end of this forecast period') : t('In the full forecast period')}: {t('expected score')}{' '}
                  <span className="font-bold tabular-nums text-[var(--gov-navy)]">{forecast14d.predicted}</span>
                  {' '}
                  <span className="text-[var(--gov-muted)]">
                    ({pct(forecast14d.predicted)}% {t('compared to today')} · {forecast14d.confidence}% {t('confidence level')})
                  </span>
                </span>
              </Bullet>
            )}
          </>
        )}
      </ul>
    </div>
  );
}

interface TrendIndicatorsProps {
  trend: TrendData;
  volatility: VolatilityData;
}

export const TrendIndicators = ({ trend, volatility }: TrendIndicatorsProps) => {
  const { t } = useLanguage();
  const getTrendIcon = () => {
    switch (trend.direction) {
      case 'positive':
        return <TrendingUp className="h-10 w-10 text-emerald-500" />;
      case 'negative':
        return <TrendingDown className="h-10 w-10 text-red-500" />;
      default:
        return <Minus className="h-10 w-10 text-gray-400" />;
    }
  };

  const getTrendColor = () => {
    switch (trend.direction) {
      case 'positive':
        return 'text-emerald-600';
      case 'negative':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const trendAccent =
    trend.direction === 'positive'
      ? 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 to-white'
      : trend.direction === 'negative'
        ? 'border-red-200/80 bg-gradient-to-br from-red-50/90 to-white'
        : 'border-slate-200/80 bg-gradient-to-br from-slate-50/80 to-white';

  const volAccent =
    volatility.level === 'high'
      ? 'border-rose-200/80 bg-gradient-to-br from-rose-50/50 to-white'
      : volatility.level === 'medium'
        ? 'border-amber-200/80 bg-gradient-to-br from-amber-50/50 to-white'
        : 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/40 to-white';

  const volLabel =
    volatility.level === 'high'
      ? 'text-rose-700'
      : volatility.level === 'medium'
        ? 'text-amber-700'
        : 'text-emerald-700';

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      <div
        className={`relative overflow-hidden rounded-2xl border p-6 shadow-sm sm:p-7 ${trendAccent}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--gov-muted)]">{t('Direction of public mood')}</p>
            <p className={`mt-2 text-3xl font-bold capitalize tracking-tight ${getTrendColor()}`}>
              {t(trend.direction)}
            </p>
          </div>
          <div className="rounded-xl bg-white/70 p-2 shadow-sm ring-1 ring-black/5">{getTrendIcon()}</div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-black/5 pt-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--gov-muted)]">{t('This week')}</p>
            <p className={`mt-1 text-lg font-semibold tabular-nums ${getTrendColor()}`}>{t(trend.weekly_change)}</p>
          </div>
          <div className="border-x border-black/5 px-3 text-center sm:px-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--gov-muted)]">{t('Today')}</p>
            <p className={`mt-1 text-lg font-semibold tabular-nums ${getTrendColor()}`}>
              {t(
                `${parseFloat(trend.daily_change) >= 0 ? '+' : ''}${trend.daily_change}`,
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--gov-muted)]">{t('Speed of change')}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--gov-navy)]">{t(trend.velocity)}</p>
          </div>
        </div>
      </div>

      <div className={`relative overflow-hidden rounded-2xl border p-6 shadow-sm sm:p-7 ${volAccent}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--gov-muted)]">{t('How stable the mood is')}</p>
            <p className={`mt-2 text-3xl font-bold capitalize tracking-tight ${volLabel}`}>{t(volatility.level)}</p>
          </div>
          <div className="rounded-xl bg-white/70 p-2 shadow-sm ring-1 ring-black/5">
            <Activity className="h-8 w-8 text-[var(--gov-navy)] opacity-70" />
          </div>
        </div>
        <div className="mt-6 flex items-end justify-between border-t border-black/5 pt-5">
          <div>
            <p className="text-[11px] font-medium text-[var(--gov-muted)]">{t('Instability score')}</p>
            <p className={`mt-1 text-3xl font-bold tabular-nums ${volLabel}`}>{t(volatility.value)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[var(--gov-muted)]">{t('Spread')}</p>
            <p className="text-lg font-semibold tabular-nums text-[var(--gov-navy)]">{t(volatility.std_dev)}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrendIndicators;
