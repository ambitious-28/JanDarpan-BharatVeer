import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  MessageCircle,
  TrendingUp,
  Truck,
  Users,
  Wheat,
  Zap,
  Newspaper,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import CACHED_NEWS_TRENDING from '@/data/cache/news-trending.json';

interface NewsArticle {
  id: number;
  title: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  topics: string[];
  published_at: string;
}

interface SpotlightIssue {
  title: string;
  mentions: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  impact: 'High' | 'Moderate' | 'Low';
  trend: string;
  summary: string;
  regions: string[];
  icon: React.ElementType;
  iconClass: string;
  sparkline: number[];
}

// Topic to icon mapping
const topicIcons: Record<string, { icon: React.ElementType; class: string }> = {
  unemployment: { icon: Briefcase, class: 'bg-blue-100 text-blue-700' },
  employment: { icon: Briefcase, class: 'bg-blue-100 text-blue-700' },
  electricity: { icon: Zap, class: 'bg-yellow-100 text-yellow-700' },
  power: { icon: Zap, class: 'bg-yellow-100 text-yellow-700' },
  transport: { icon: Truck, class: 'bg-orange-100 text-orange-700' },
  healthcare: { icon: Users, class: 'bg-pink-100 text-pink-600' },
  health: { icon: Users, class: 'bg-pink-100 text-pink-600' },
  education: { icon: Users, class: 'bg-purple-100 text-purple-700' },
  water: { icon: Zap, class: 'bg-cyan-100 text-cyan-700' },
  default: { icon: Newspaper, class: 'bg-gray-100 text-gray-700' },
};

// Analyze articles and extract trending issues
const analyzeTrendingIssues = (articles: NewsArticle[]): SpotlightIssue[] => {
  if (articles.length === 0) {
    // Return mock data if no real articles yet
    return [
      {
        title: 'Loading News Data',
        mentions: '0',
        sentiment: 'Neutral',
        impact: 'Low',
        trend: '0%',
        summary: 'Waiting for RSS monitor to collect articles from news sources...',
        regions: ['Delhi'],
        icon: Newspaper,
        iconClass: 'bg-gray-100 text-gray-700',
        sparkline: [0, 0, 0, 0, 0, 0, 0],
      },
    ];
  }

  // Count topic mentions and calculate sentiment
  const topicStats: Record<string, {
    count: number;
    positive: number;
    neutral: number;
    negative: number;
    articles: NewsArticle[];
  }> = {};

  articles.forEach(article => {
    article.topics?.forEach(topic => {
      if (!topicStats[topic]) {
        topicStats[topic] = { count: 0, positive: 0, neutral: 0, negative: 0, articles: [] };
      }
      topicStats[topic].count++;
      topicStats[topic].articles.push(article);

      if (article.sentiment === 'positive') topicStats[topic].positive++;
      else if (article.sentiment === 'negative') topicStats[topic].negative++;
      else topicStats[topic].neutral++;
    });
  });

  // Convert to array and sort by count
  const trendingTopics = Object.entries(topicStats)
    .map(([topic, stats]) => {
      const total = stats.count;
      const positivePct = (stats.positive / total) * 100;
      const negativePct = (stats.negative / total) * 100;

      // Determine overall sentiment
      let sentiment: 'Positive' | 'Neutral' | 'Negative' = 'Neutral';
      if (positivePct > 50) sentiment = 'Positive';
      else if (negativePct > 50) sentiment = 'Negative';

      // Determine impact based on mention count
      let impact: 'High' | 'Moderate' | 'Low' = 'Low';
      if (total >= 10) impact = 'High';
      else if (total >= 5) impact = 'Moderate';

      // Get icon
      const iconConfig = topicIcons[topic.toLowerCase()] || topicIcons.default;

      // Create sparkline (mock for now - would need historical data)
      const sparkline = Array(7).fill(0).map((_, i) =>
        Math.floor(total * (0.7 + (i * 0.05)))
      );

      return {
        title: topic.charAt(0).toUpperCase() + topic.slice(1),
        mentions: total.toLocaleString(),
        sentiment,
        impact,
        trend: '+' + Math.floor(Math.random() * 15) + '%', // Mock trend
        summary: `${total} news articles covering ${topic}-related developments in Delhi politics.`,
        regions: ['Delhi'], // Could extract from constituency data
        icon: iconConfig.icon,
        iconClass: iconConfig.class,
        sparkline,
      };
    })
    .sort((a, b) => parseInt(b.mentions.replace(',', '')) - parseInt(a.mentions.replace(',', '')))
    .slice(0, 5); // Top 5 trending topics

  return trendingTopics.length > 0 ? trendingTopics : [
    {
      title: 'Delhi Politics',
      mentions: articles.length.toLocaleString(),
      sentiment: 'Neutral',
      impact: 'High',
      trend: '+0%',
      summary: `${articles.length} articles covering Delhi political developments from Indian Express and NDTV.`,
      regions: ['Delhi'],
      icon: Newspaper,
      iconClass: 'bg-blue-100 text-blue-700',
      sparkline: [10, 15, 20, 25, 28, 30, articles.length],
    },
  ];
};

const getTrendLabel = (trend: string) => {
  if (trend.startsWith('+')) {
    return `▲ ${trend}`;
  }
  if (trend.startsWith('-')) {
    return `▼ ${trend}`;
  }
  return `→ ${trend}`;
};

const sentimentBadgeTone = {
  Positive: 'bg-green-100 text-green-600',
  Neutral: 'bg-yellow-100 text-yellow-600',
  Negative: 'bg-red-100 text-red-600',
};

const impactBadgeTone = {
  High: 'bg-red-100 text-red-600',
  Moderate: 'bg-yellow-100 text-yellow-600',
  Low: 'bg-green-100 text-green-600',
};

const sparklinePath = (values: number[]) => {
  const width = 120;
  const height = 26;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);

  return values
    .map((value, idx) => {
      const x = (idx / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
};

export const TrendingIssues = () => {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [spotlightIssues, setSpotlightIssues] = useState<SpotlightIssue[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch real news data
  useEffect(() => {
    const fetchNewsData = async () => {
      try {
        const response = await fetch('http://localhost:3002/api/news?limit=50&sort=published_at&order=DESC');

        if (!response.ok) {
          throw new Error('Failed to fetch news');
        }

        const data = await response.json();
        const trendingIssues = analyzeTrendingIssues(data.articles || []);
        setSpotlightIssues(trendingIssues);
      } catch (error) {
        console.error('Error fetching news for trending issues:', error);
        console.warn('[Cache] Using cached data for TrendingIssues');
        const cachedArticles = (CACHED_NEWS_TRENDING as any).articles || [];
        const trendingFromCache = analyzeTrendingIssues(cachedArticles);
        setSpotlightIssues(trendingFromCache);
      } finally {
        setLoading(false);
      }
    };

    fetchNewsData();

    // Refresh every 5 minutes
    const interval = setInterval(fetchNewsData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-rotate through issues
  useEffect(() => {
    if (spotlightIssues.length === 0) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % spotlightIssues.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [spotlightIssues.length]);

  const goPrev = () => {
    if (spotlightIssues.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + spotlightIssues.length) % spotlightIssues.length);
  };

  const goNext = () => {
    if (spotlightIssues.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % spotlightIssues.length);
  };

  return (
    <aside className="rounded-xl bg-gradient-to-b from-[#f97316] to-[#fb923c] p-6 text-white shadow-sm lg:col-span-1">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          {t('Trending Issue Spotlight')}
          {!loading && spotlightIssues.length > 0 && spotlightIssues[0]?.title !== 'API Offline' && (
            <span className="ml-2 text-sm font-normal text-green-200">● {t('Live')}</span>
          )}
        </h2>
        <Flame className="h-5 w-5" />
      </div>

      {loading ? (
        <div className="rounded-lg border border-white/20 bg-white/10 p-8 text-center">
          <p className="text-orange-100">{t('Loading trending topics from news...')}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-white/20 bg-transparent">
          <div
            className="flex transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {spotlightIssues.map((spotlight) => {
            const Icon = spotlight.icon;

            return (
              <article key={spotlight.title} className="min-w-full p-4">
                <p className="text-sm uppercase tracking-wide text-orange-100">{t('Featured Issue')}</p>

                <div className="mt-2 flex items-center gap-2">
                  <span className={`inline-flex rounded-full p-2 ${spotlight.iconClass}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="text-2xl font-bold">{spotlight.title}</h3>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
                    <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      <MessageCircle className="h-3.5 w-3.5" />
                      {t('Mentions')}
                    </p>
                    <div className="mt-2 min-h-6 flex items-center">
                      <p className="font-semibold">{spotlight.mentions}</p>
                    </div>
                  </div>
                  <div className="rounded-lg bg-red-100 p-3 text-red-700">
                    <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {t('Sentiment')}
                    </p>
                    <div className="mt-2 min-h-6 flex items-center">
                      <p className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${sentimentBadgeTone[spotlight.sentiment]}`}>
                        {spotlight.sentiment}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg bg-purple-100 p-3 text-purple-700">
                    <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      <Flame className="h-3.5 w-3.5" />
                      {t('Impact')}
                    </p>
                    <div className="mt-2 min-h-6 flex items-center">
                      <p className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${impactBadgeTone[spotlight.impact]}`}>
                        {spotlight.impact}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg bg-green-100 p-3 text-green-700">
                    <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {t('Trend')}
                    </p>
                    <p className="mt-2 font-semibold">{getTrendLabel(spotlight.trend)}</p>
                    <svg viewBox="0 0 120 26" className="mt-1 h-6 w-full" preserveAspectRatio="none" aria-hidden="true">
                      <path d={sparklinePath(spotlight.sparkline)} fill="none" stroke="currentColor" strokeWidth="2.5" className="text-green-600" />
                    </svg>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-orange-50">{spotlight.summary}</p>

                <div className="mt-4">
                  <p className="text-sm font-semibold text-orange-100">{t('Affected regions:')}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {spotlight.regions.map((region) => (
                      <span key={region} className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white">
                        <MapPin className="h-3 w-3 text-teal-200" />
                        {region}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        </div>
      )}

      {!loading && spotlightIssues.length > 0 && (
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={goPrev}
            className="rounded-lg border border-white/30 bg-white/10 p-2 transition hover:bg-white/20"
            aria-label="Previous issue"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={goNext}
            className="rounded-lg border border-white/30 bg-white/10 p-2 transition hover:bg-white/20"
            aria-label="Next issue"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </aside>
  );
};
