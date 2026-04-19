import { useState, useEffect } from 'react';
import CACHED_TOPIC_DELHI from '@/data/cache/topic-search-delhi.json';
import CACHED_TOPIC_WATER from '@/data/cache/topic-search-water.json';
import CACHED_TOPIC_BJP_RALLY from '@/data/cache/topic-search-bjp-rally.json';

const TOPIC_EMOTION_CACHE: Record<string, any> = {
  'delhi': CACHED_TOPIC_DELHI,
  'delhi politics': CACHED_TOPIC_DELHI,
  'water': CACHED_TOPIC_WATER,
  'water crisis': CACHED_TOPIC_WATER,
  'bjp': CACHED_TOPIC_BJP_RALLY,
  'bjp rally': CACHED_TOPIC_BJP_RALLY,
  'rally': CACHED_TOPIC_BJP_RALLY,
};
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Flame,
  Smile,
  Frown,
  Meh,
  Zap,
  Trash2,
  AlertCircle,
  RefreshCw,
  Newspaper,
  Youtube,
  TrendingUp,
} from 'lucide-react';
import type { EmotionLabel } from '../types/sentiment';
import { useLanguage } from '../i18n/LanguageContext';

interface TopicEmotionSearchProps {
  initialQuery?: string;
  onTopicSelect?: (topic: string) => void;
  compact?: boolean;
}

interface EmotionData {
  emotion: string;
  percentage: number;
  count: number;
  avg_confidence: number;
}

interface SampleContent {
  text: string;
  emotion: string;
  sentiment: string;
  source: 'news' | 'youtube';
  date: string;
}

interface TopicSearchResponse {
  success: boolean;
  query: string;
  total_matches: number;
  emotions: EmotionData[];
  dominant_emotion: string | null;
  sentiment_breakdown: {
    positive: number;
    neutral: number;
    negative: number;
  };
  sample_content: SampleContent[];
  source_breakdown: {
    news: number;
    youtube: number;
  };
  period: string;
  message?: string;
}

const TRENDING_TOPICS = [
  'Water Crisis',
  'Electricity',
  'BJP',
  'AAP',
  'Kejriwal',
  'Unemployment',
  'Healthcare',
  'Education',
];

const EMOTION_CONFIG: Record<string, {
  icon: typeof Flame;
  label: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  iconClass: string;
}> = {
  anger: {
    icon: Flame,
    label: 'Anger',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200',
    textClass: 'text-red-700',
    iconClass: 'text-red-600',
  },
  joy: {
    icon: Smile,
    label: 'Joy',
    bgClass: 'bg-yellow-50',
    borderClass: 'border-yellow-200',
    textClass: 'text-yellow-700',
    iconClass: 'text-yellow-600',
  },
  fear: {
    icon: Zap,
    label: 'Fear',
    bgClass: 'bg-purple-50',
    borderClass: 'border-purple-200',
    textClass: 'text-purple-700',
    iconClass: 'text-purple-600',
  },
  sadness: {
    icon: Frown,
    label: 'Sadness',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
    iconClass: 'text-blue-600',
  },
  surprise: {
    icon: AlertCircle,
    label: 'Surprise',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
    iconClass: 'text-amber-600',
  },
  disgust: {
    icon: Trash2,
    label: 'Disgust',
    bgClass: 'bg-green-50',
    borderClass: 'border-green-200',
    textClass: 'text-green-700',
    iconClass: 'text-green-600',
  },
  neutral: {
    icon: Meh,
    label: 'Neutral',
    bgClass: 'bg-gray-50',
    borderClass: 'border-gray-200',
    textClass: 'text-gray-700',
    iconClass: 'text-gray-600',
  },
};

const getEmotionConfig = (emotion: string) => {
  return EMOTION_CONFIG[emotion.toLowerCase()] || EMOTION_CONFIG.neutral;
};

const getEmotionInterpretation = (emotion: string, topic: string): string => {
  const interpretations: Record<string, string> = {
    anger: `Public is expressing frustration regarding ${topic}`,
    joy: `Positive reception and satisfaction with ${topic}`,
    fear: `Concern and anxiety about ${topic}`,
    sadness: `Disappointment expressed about ${topic}`,
    neutral: `Balanced, objective discussion about ${topic}`,
    disgust: `Strong disapproval expressed towards ${topic}`,
    surprise: `Unexpected reactions to developments in ${topic}`,
  };
  return interpretations[emotion.toLowerCase()] || `Mixed emotions regarding ${topic}`;
};

export const TopicEmotionSearch = ({
  initialQuery = '',
  onTopicSelect,
  compact = false,
}: TopicEmotionSearchProps) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TopicSearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
      runSearch(initialQuery);
    }
  }, [initialQuery]);

  const runSearch = async (query?: string) => {
    const searchTerm = (query || searchQuery).trim();
    if (!searchTerm) return;

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const response = await fetch(
        `http://localhost:3002/api/sentiment/topic-search?q=${encodeURIComponent(searchTerm)}&period=7d`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch topic emotions');
      }

      const result = await response.json();
      setData(result);

      if (onTopicSelect) {
        onTopicSelect(searchTerm);
      }
    } catch (err) {
      console.error('Error searching topic:', err);
      // Try cached data
      const lower = searchTerm.toLowerCase();
      const cachedKey = Object.keys(TOPIC_EMOTION_CACHE).find(
        (k) => lower.includes(k) || k.includes(lower)
      );
      if (cachedKey) {
        console.warn('[Cache] Using cached topic emotion data');
        setData(TOPIC_EMOTION_CACHE[cachedKey]);
        setError(null);
      } else {
        setError('Failed to search topic emotions. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      runSearch();
    }
  };

  const handleTrendingClick = (topic: string) => {
    setSearchQuery(topic);
    runSearch(topic);
  };

  return (
    <div className={compact ? '' : 'space-y-6'}>
      {/* Search Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-[var(--gov-navy)]">
            {t('Topic-Driven Emotion Analysis')}
          </h3>
        </div>
        <p className="text-sm text-[var(--gov-muted)]">
          {t('Search any topic to see how people feel about it based on news and social media')}
        </p>

        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--gov-muted)]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("Search topics like 'water crisis', 'BJP', 'electricity'...")}
              className="h-11 w-full rounded-xl border border-[var(--gov-border)] bg-white pl-10 pr-4 text-sm text-[var(--gov-text)] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <button
            onClick={() => runSearch()}
            disabled={loading || !searchQuery.trim()}
            className="h-11 rounded-xl bg-[var(--gov-navy)] px-6 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              t('Analyze')
            )}
          </button>
        </div>

        {/* Trending Topics */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--gov-muted)]">{t('Trending:')}</span>
          {TRENDING_TOPICS.map((topic) => (
            <button
              key={topic}
              onClick={() => handleTrendingClick(topic)}
              className="rounded-full border border-[var(--gov-border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--gov-text)] transition-all hover:border-indigo-300 hover:bg-indigo-50"
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Results Section */}
      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center py-12"
          >
            <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
            <span className="ml-3 text-sm text-[var(--gov-muted)]">
              {t('Analyzing emotions for')} "{searchQuery}"...
            </span>
          </motion.div>
        )}

        {error && !loading && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-center"
          >
            <p className="text-sm text-red-700">{error}</p>
            <button
              onClick={() => runSearch()}
              className="mt-2 text-xs text-red-600 hover:underline"
            >
              {t('Try again')}
            </button>
          </motion.div>
        )}

        {!loading && !error && data && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Results Header */}
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-lg font-semibold text-[var(--gov-navy)]">
                  {t('Results for')} "{data.query}"
                </h4>
                <p className="text-sm text-[var(--gov-muted)]">
                  {data.total_matches} {t('mentions analyzed from last 7 days')}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[var(--gov-muted)]">
                <div className="flex items-center gap-1">
                  <Newspaper className="h-4 w-4" />
                  <span>{data.source_breakdown.news} {t('news')}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Youtube className="h-4 w-4 text-red-600" />
                  <span>{data.source_breakdown.youtube} {t('comments')}</span>
                </div>
              </div>
            </div>

            {data.total_matches === 0 ? (
              <div className="rounded-xl border border-[var(--gov-border)] bg-white p-8 text-center">
                <Meh className="mx-auto h-12 w-12 text-gray-400" />
                <h4 className="mt-4 text-lg font-semibold text-[var(--gov-text)]">
                  {t('No content found')}
                </h4>
                <p className="mt-2 text-sm text-[var(--gov-muted)]">
                  {t('No news or comments found matching')} "{data.query}" {t('in the last 7 days. Try a different search term.')}
                </p>
              </div>
            ) : (
              <>
                {/* Emotion Cards Grid */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {data.emotions.slice(0, 7).map((emotionData) => {
                    const config = getEmotionConfig(emotionData.emotion);
                    const Icon = config.icon;
                    const isDominant = emotionData.emotion === data.dominant_emotion;

                    return (
                      <motion.div
                        key={emotionData.emotion}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`rounded-xl border p-4 transition-all ${config.bgClass} ${config.borderClass} ${isDominant ? 'ring-2 ring-indigo-400 ring-offset-2' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-white p-2 shadow-sm">
                            <Icon className={`h-5 w-5 ${config.iconClass}`} />
                          </div>
                          <div>
                            <p className={`text-xs font-medium uppercase tracking-wide ${config.textClass} opacity-75`}>
                              {config.label}
                              {isDominant && (
                                <span className="ml-1.5 rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] text-indigo-700">
                                  {t('Dominant')}
                                </span>
                              )}
                            </p>
                            <p className={`text-2xl font-bold ${config.textClass}`}>
                              {emotionData.percentage}%
                            </p>
                          </div>
                        </div>
                        <p className={`mt-2 text-xs ${config.textClass}`}>
                          {emotionData.count} {t('mentions')}
                        </p>
                        {/* Progress bar */}
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white">
                          <div
                            className={`h-full transition-all duration-500 ${config.textClass.replace('text-', 'bg-')}`}
                            style={{ width: `${emotionData.percentage}%` }}
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Dominant Emotion Insight */}
                {data.dominant_emotion && (
                  <div className="rounded-xl border border-[var(--gov-border)] bg-white p-5">
                    <div className="flex items-start gap-4">
                      <div className={`rounded-lg p-3 ${getEmotionConfig(data.dominant_emotion).bgClass}`}>
                        {(() => {
                          const Icon = getEmotionConfig(data.dominant_emotion).icon;
                          return <Icon className={`h-6 w-6 ${getEmotionConfig(data.dominant_emotion).iconClass}`} />;
                        })()}
                      </div>
                      <div>
                        <h4 className="font-semibold text-[var(--gov-text)]">
                          {t('Dominant Emotion:')} {getEmotionConfig(data.dominant_emotion).label}
                        </h4>
                        <p className="mt-1 text-sm text-[var(--gov-muted)]">
                          {getEmotionInterpretation(data.dominant_emotion, data.query)}
                        </p>
                      </div>
                    </div>

                    {/* Sentiment Breakdown */}
                    <div className="mt-4 flex items-center gap-4 border-t border-[var(--gov-border)] pt-4">
                      <span className="text-xs font-medium text-[var(--gov-muted)]">{t('Sentiment:')}</span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                          {data.sentiment_breakdown.positive}% {t('Positive')}
                        </span>
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                          {data.sentiment_breakdown.neutral}% {t('Neutral')}
                        </span>
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                          {data.sentiment_breakdown.negative}% {t('Negative')}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sample Content (Evidence) */}
                {data.sample_content.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-[var(--gov-navy)]">
                      {t('Sample Content (Evidence)')}
                    </h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {data.sample_content.slice(0, 6).map((content, idx) => {
                        const config = getEmotionConfig(content.emotion);
                        const Icon = config.icon;

                        return (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className={`rounded-xl border p-4 ${config.bgClass} ${config.borderClass}`}
                          >
                            <div className="mb-2 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Icon className={`h-4 w-4 ${config.iconClass}`} />
                                <span className={`text-xs font-semibold ${config.textClass}`}>
                                  {config.label}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-[var(--gov-muted)]">
                                {content.source === 'youtube' ? (
                                  <Youtube className="h-3.5 w-3.5 text-red-600" />
                                ) : (
                                  <Newspaper className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  {new Date(content.date).toLocaleDateString('en-IN', {
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </span>
                              </div>
                            </div>
                            <p className="text-sm leading-relaxed text-[var(--gov-text)]">
                              "{content.text}"
                            </p>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}

        {!loading && !error && !data && hasSearched && (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-xl border border-[var(--gov-border)] bg-white p-8 text-center"
          >
            <Search className="mx-auto h-12 w-12 text-gray-400" />
            <h4 className="mt-4 text-lg font-semibold text-[var(--gov-text)]">
              {t('Search for a topic')}
            </h4>
            <p className="mt-2 text-sm text-[var(--gov-muted)]">
              {t('Enter a topic above or click on a trending topic to analyze public emotions')}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
