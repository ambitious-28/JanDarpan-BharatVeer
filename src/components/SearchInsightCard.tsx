import {
  AlertTriangle,
  Lightbulb,
  MapPin,
  MessageCircle,
  Newspaper,
  TrendingUp,
  Twitter,
  X,
  Zap,
  BarChart3,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface SentimentBreakdown {
  positive: number;
  neutral: number;
  negative: number;
}

export interface InsightCardData {
  title: string;
  type: 'party' | 'issue';
  sentiment: SentimentBreakdown;
  summary: string;
  regions: string[];
  recommendation: string;
  sources: string[];
  discussionVolume?: string;
}

interface SearchInsightCardProps {
  title: string;
  sentiment: SentimentBreakdown;
  summary: string;
  regions: string[];
  recommendation: string;
  sources: string[];
  type: 'party' | 'issue';
  discussionVolume?: string;
  onClose: () => void;
}

export const SearchInsightCard = ({
  title,
  sentiment,
  summary,
  regions,
  recommendation,
  sources,
  type,
  discussionVolume,
  onClose,
}: SearchInsightCardProps) => {
  const { t } = useLanguage();
  const totalSentiment = Math.max(sentiment.positive + sentiment.neutral + sentiment.negative, 1);
  const sentimentBars = [
    {
      key: 'positive',
      labelKey: 'Positive',
      value: sentiment.positive,
      barClass: 'bg-emerald-500',
      trackClass: 'bg-emerald-100',
    },
    {
      key: 'neutral',
      labelKey: 'Neutral',
      value: sentiment.neutral,
      barClass: 'bg-amber-500',
      trackClass: 'bg-amber-100',
    },
    {
      key: 'negative',
      labelKey: 'Negative',
      value: sentiment.negative,
      barClass: 'bg-rose-500',
      trackClass: 'bg-rose-100',
    },
  ];

  const status = sentiment.negative >= 40
    ? { labelKey: 'Rising Concern', tone: 'text-orange-700 bg-orange-100', icon: AlertTriangle }
    : { labelKey: 'Stable Monitoring', tone: 'text-blue-700 bg-blue-100', icon: TrendingUp };

  const sourceIcon = (source: string) => {
    const normalized = source.toLowerCase();
    if (normalized.includes('twitter')) return Twitter;
    if (normalized.includes('news')) return Newspaper;
    if (normalized.includes('survey')) return BarChart3;
    if (normalized.includes('field')) return MapPin;
    return MessageCircle;
  };

  const StatusIcon = status.icon;

  return (
    <div className="relative w-full max-w-2xl rounded-2xl border border-[var(--gov-border)] bg-white p-6 shadow-2xl sm:p-7">
      <button
        onClick={onClose}
        aria-label="Close insight card"
        className="absolute right-4 top-4 rounded-lg border border-[var(--gov-border)] p-2 text-[var(--gov-muted)] transition hover:bg-[var(--gov-soft)] hover:text-[var(--gov-navy)]"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="pr-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--gov-saffron)]">
          {type === 'party' ? t('Political Party Intelligence') : t('Public Issue Intelligence')}
        </p>
        <h3 className="mt-2 text-2xl font-semibold text-[var(--gov-navy)]">{title}</h3>
        <span className={`mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${status.tone}`}>
          <StatusIcon className="h-3.5 w-3.5" />
          {t(status.labelKey)}
        </span>
      </div>

      <div className="mt-6 space-y-6 text-sm text-[var(--gov-text)]">
        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Sentiment Overview')}</p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">{t('Positive')} {sentiment.positive}%</span>
            <span className="rounded-full bg-yellow-100 px-3 py-1 text-yellow-700">{t('Neutral')} {sentiment.neutral}%</span>
            <span className="rounded-full bg-red-100 px-3 py-1 text-red-700">{t('Negative')} {sentiment.negative}%</span>
          </div>
        </section>

        <section className="border-t border-gray-200 pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Sentiment Trend')}</p>
          <div className="space-y-3">
            {sentimentBars.map((item) => (
              <div key={item.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--gov-text)]">{t(item.labelKey)}</span>
                  <span className="text-[var(--gov-muted)]">{item.value}%</span>
                </div>
                <div className={`h-2.5 w-full rounded-full ${item.trackClass}`}>
                  <div
                    className={`h-2.5 rounded-full ${item.barClass} transition-all duration-500`}
                    style={{ width: `${Math.round((item.value / totalSentiment) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-gray-200 pt-5">
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">
            <MessageCircle className="h-4 w-4" />
            {t('Discussion Volume')}
          </p>
          <p className="font-semibold text-[var(--gov-navy)]">{discussionVolume ?? t('Insufficient direct matches')}</p>
          <p className="mt-1 text-xs text-orange-700">{t('+18% increase from yesterday')}</p>
        </section>

        <section className="border-t border-gray-200 pt-5">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">
            <MapPin className="h-4 w-4" />
            {t('Key Regions')}
          </p>
          <div className="flex flex-wrap gap-2">
            {regions.map((region) => (
              <span key={region} className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">
                {region}
              </span>
            ))}
          </div>
        </section>

        <section className="border-t border-gray-200 pt-5">
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">
            <Lightbulb className="h-4 w-4" />
            {t('AI Summary')}
          </p>
          <p className="leading-relaxed">{summary}</p>
        </section>

        <section className="border-t border-gray-200 pt-5">
          <div className="rounded-xl bg-orange-50 bg-gradient-to-r from-orange-50 to-amber-50 p-4">
            <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-orange-700">
              <Zap className="h-4 w-4" />
              {t('Strategic Recommendation')}
            </p>
            <p className="leading-relaxed text-[var(--gov-text)]">{recommendation}</p>
          </div>
        </section>

        <section className="border-t border-gray-200 pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Sources')}</p>
          <div className="flex flex-wrap gap-3">
            {sources.map((source) => {
              const Icon = sourceIcon(source);
              return (
                <span key={source} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gov-soft)] px-3 py-1.5 text-xs text-[var(--gov-text)]">
                  <Icon className="h-3.5 w-3.5" />
                  {source}
                </span>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
