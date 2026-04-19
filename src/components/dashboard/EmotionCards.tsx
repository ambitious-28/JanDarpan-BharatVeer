import { useEffect, useState } from 'react';
import { Flame, Smile, Frown, Meh, Zap, Trash2, RefreshCw, Newspaper, Youtube } from 'lucide-react';
import type { EmotionLabel } from '../../types/sentiment';
import { useLanguage } from '../../i18n/LanguageContext';
import CACHED from '@/data/cache/emotions.json';

interface EmotionCardsProps {
  constituencyId?: number;
  period?: '24h' | '7d' | '30d' | '90d';
  showSourceBreakdown?: boolean;
  compact?: boolean;
}

interface EmotionData {
  emotion: EmotionLabel;
  percentage: number;
  count: number;
  avg_confidence: number;
}

interface EmotionResponse {
  success: boolean;
  emotions: EmotionData[];
  dominant_emotion: EmotionLabel;
  total_mentions: number;
  source_breakdown: {
    news: number;
    youtube: number;
  };
  period: string;
}

export const EmotionCards = ({
  constituencyId,
  period = '7d',
  showSourceBreakdown = true,
  compact = false
}: EmotionCardsProps) => {
  const { t } = useLanguage();
  const [data, setData] = useState<EmotionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchEmotions();
  }, [constituencyId, period]);

  const fetchEmotions = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({ period });
      if (constituencyId) {
        params.append('constituency_id', constituencyId.toString());
      }

      const response = await fetch(
        `http://localhost:3002/api/sentiment/emotions?${params}`
      );

      if (!response.ok) throw new Error('Failed to fetch emotion data');

      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error('Error fetching emotions:', err);
      console.warn('[Cache] Using cached data');
      setData(CACHED as EmotionResponse);
    } finally {
      setLoading(false);
    }
  };

  const getEmotionConfig = (emotion: EmotionLabel) => {
    const configs: Record<EmotionLabel, {
      icon: typeof Flame;
      label: string;
      bgClass: string;
      borderClass: string;
      textClass: string;
      iconClass: string;
      barColor: string;
    }> = {
      anger: {
        icon: Flame,
        label: 'Anger',
        bgClass: 'bg-red-50',
        borderClass: 'border-red-200',
        textClass: 'text-red-700',
        iconClass: 'text-red-600',
        barColor: 'bg-red-500'
      },
      joy: {
        icon: Smile,
        label: 'Joy',
        bgClass: 'bg-yellow-50',
        borderClass: 'border-yellow-200',
        textClass: 'text-yellow-700',
        iconClass: 'text-yellow-600',
        barColor: 'bg-yellow-500'
      },
      fear: {
        icon: Zap,
        label: 'Fear',
        bgClass: 'bg-purple-50',
        borderClass: 'border-purple-200',
        textClass: 'text-purple-700',
        iconClass: 'text-purple-600',
        barColor: 'bg-purple-500'
      },
      sadness: {
        icon: Frown,
        label: 'Sadness',
        bgClass: 'bg-blue-50',
        borderClass: 'border-blue-200',
        textClass: 'text-blue-700',
        iconClass: 'text-blue-600',
        barColor: 'bg-blue-500'
      },
      surprise: {
        icon: Zap,
        label: 'Surprise',
        bgClass: 'bg-amber-50',
        borderClass: 'border-amber-200',
        textClass: 'text-amber-700',
        iconClass: 'text-amber-600',
        barColor: 'bg-amber-500'
      },
      disgust: {
        icon: Trash2,
        label: 'Disgust',
        bgClass: 'bg-green-50',
        borderClass: 'border-green-200',
        textClass: 'text-green-700',
        iconClass: 'text-green-600',
        barColor: 'bg-green-500'
      },
      neutral: {
        icon: Meh,
        label: 'Neutral',
        bgClass: 'bg-gray-50',
        borderClass: 'border-gray-200',
        textClass: 'text-gray-700',
        iconClass: 'text-gray-600',
        barColor: 'bg-gray-500'
      }
    };

    return configs[emotion] || configs.neutral;
  };

  const getEmotionInterpretation = (emotion: EmotionLabel): string => {
    const interpretations: Record<EmotionLabel, string> = {
      anger: 'frustration with current issues',
      joy: 'satisfaction with developments',
      fear: 'concern about the future',
      sadness: 'disappointment with outcomes',
      neutral: 'balanced, objective discussion',
      disgust: 'strong disapproval',
      surprise: 'unexpected reactions to events'
    };
    return interpretations[emotion] || 'varied public sentiment';
  };

  if (loading) {
    return (
      <div className={compact ? 'p-4' : ''}>
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="h-6 w-6 animate-spin text-[var(--gov-muted)]" />
          <span className="ml-2 text-sm text-[var(--gov-muted)]">{t('Loading emotions...')}</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={compact ? 'p-4' : ''}>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
          <p className="text-sm text-red-700">{error || 'No data available'}</p>
          <button
            onClick={fetchEmotions}
            className="mt-2 text-xs text-red-600 hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (data.total_mentions === 0) {
    return (
      <div className={compact ? 'p-4' : ''}>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-[var(--gov-navy)]">
            {t('Emotional Landscape')}
          </h2>
          <p className="mt-1 text-sm text-[var(--gov-muted)]">
            {t('Waiting for data to be processed with AI emotion detection')}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--gov-border)] bg-white p-8 text-center">
          <Meh className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-semibold text-[var(--gov-text)]">
            {t('No emotion data available yet')}
          </h3>
          <p className="mt-2 text-sm text-[var(--gov-muted)]">
            {t('Emotion analysis will appear once new articles and comments are processed.')}
            <br />
            {t('Existing data needs to be re-analyzed with the AI model.')}
          </p>
          <button
            onClick={fetchEmotions}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm text-white hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" />
            {t('Refresh')}
          </button>
        </div>
      </div>
    );
  }

  // Ensure we have all 7 emotions
  const allEmotions: EmotionLabel[] = ['anger', 'joy', 'fear', 'sadness', 'surprise', 'disgust', 'neutral'];
  const emotionsMap = new Map(data.emotions.map(e => [e.emotion, e]));

  const displayEmotions = allEmotions.map(emotion =>
    emotionsMap.get(emotion) || { emotion, percentage: 0, count: 0, avg_confidence: 0 }
  ).sort((a, b) => b.percentage - a.percentage);

  return (
    <div className={compact ? 'p-4' : ''}>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[var(--gov-navy)]">
            {t('Emotional Landscape')}
          </h2>
          <p className="mt-1 text-sm text-[var(--gov-muted)]">
            {t('Public emotion breakdown from')} {data.total_mentions.toLocaleString()} {t('analyzed items')} ({period === '24h' ? t('Last 24 hours') : period === '7d' ? t('Last 7 days') : period === '30d' ? t('Last 30 days') : t('Last 90 days')})
          </p>
        </div>

        {showSourceBreakdown && (
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-[var(--gov-muted)]">
              <Newspaper className="h-4 w-4" />
              <span>{data.source_breakdown.news} {t('news')}</span>
            </div>
            <div className="flex items-center gap-2 text-[var(--gov-muted)]">
              <Youtube className="h-4 w-4 text-red-600" />
              <span>{data.source_breakdown.youtube} {t('comments')}</span>
            </div>
          </div>
        )}
      </div>

      <div className={`grid gap-4 ${compact ? 'grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
        {displayEmotions.map((emotionData) => {
          const config = getEmotionConfig(emotionData.emotion as EmotionLabel);
          const Icon = config.icon;

          return (
            <div
              key={emotionData.emotion}
              className={`rounded-xl border p-${compact ? '4' : '6'} transition-all hover:shadow-md ${config.bgClass} ${config.borderClass}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-white p-2.5 shadow-sm">
                    <Icon className={`h-${compact ? '5' : '6'} w-${compact ? '5' : '6'} ${config.iconClass}`} />
                  </div>
                  <div>
                    <p className={`text-xs font-medium uppercase tracking-wide ${config.textClass} opacity-75`}>
                      {t(config.label)}
                    </p>
                    <p className={`text-${compact ? '2xl' : '3xl'} font-bold ${config.textClass}`}>
                      {emotionData.percentage}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs">
                <span className={config.textClass}>
                  {emotionData.count.toLocaleString()} {t('mentions')}
                </span>
              </div>

              {/* Progress bar */}
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white">
                <div
                  className={`h-full ${config.barColor} transition-all duration-500`}
                  style={{ width: `${emotionData.percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Dominant Emotion Insight */}
      {data.dominant_emotion && data.emotions.length > 0 && (
        <div className="mt-6 rounded-xl border border-[var(--gov-border)] bg-white p-6">
          <div className="flex items-start gap-4">
            <div className={`rounded-lg p-3 ${getEmotionConfig(data.dominant_emotion).bgClass}`}>
              {(() => {
                const Icon = getEmotionConfig(data.dominant_emotion).icon;
                return <Icon className={`h-6 w-6 ${getEmotionConfig(data.dominant_emotion).iconClass}`} />;
              })()}
            </div>
            <div>
              <h3 className="font-semibold text-[var(--gov-text)]">
                {t('Dominant Emotion')}: {t(getEmotionConfig(data.dominant_emotion).label)}
              </h3>
              <p className="mt-1 text-sm text-[var(--gov-muted)]">
                {data.emotions[0]?.percentage || 0}% {t('of analyzed content expresses')} {t(data.dominant_emotion)},
                {t('indicating')} {t(getEmotionInterpretation(data.dominant_emotion))}.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
