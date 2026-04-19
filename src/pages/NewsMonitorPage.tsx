import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Newspaper, Search, TrendingUp, Radio, AlertCircle, ExternalLink, Clock } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import CACHED_NEWS from '@/data/cache/news-trending.json';
import CACHED_FEED_HEALTH from '@/data/cache/feed-health.json';
import CACHED_SENTIMENT_SUMMARY from '@/data/cache/sentiment-summary.json';

interface NewsArticle {
  id: number;
  title: string;
  source_name: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  published_at: string;
  article_url: string;
  excerpt?: string;
  sentiment_confidence: number;
}

interface FeedHealth {
  id: string;
  name: string;
  enabled: boolean;
  status: string;
  lastFetchAt?: string;
  consecutiveFailures: number;
  lastError?: string;
  stats?: {
    totalItems?: number;
    newArticles?: number;
    duplicates?: number;
    filtered?: number;
    errors?: number;
  };
}

interface SentimentSummary {
  total_articles: number;
  positive_pct: string;
  neutral_pct: string;
  negative_pct: string;
  avg_confidence: string;
  source_count: number;
}

const sentimentColors = {
  positive: 'bg-green-100 text-green-700 border-green-200',
  neutral: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  negative: 'bg-red-100 text-red-700 border-red-200',
};

const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
};

export const NewsMonitorPage = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [feedHealth, setFeedHealth] = useState<FeedHealth[]>([]);
  const [sentimentSummary, setSentimentSummary] = useState<SentimentSummary | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch news articles
  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await fetch('http://localhost:3002/api/news?limit=20&sort=published_at&order=DESC&keyword=Delhi');
        if (!response.ok) throw new Error('Failed to fetch news');
        const data = await response.json();
        setArticles(data.articles || []);
      } catch (err) {
        console.error('Error fetching news:', err);
        const cached = (CACHED_NEWS as any)?.articles;
        if (Array.isArray(cached) && cached.length > 0) {
          setArticles(cached as NewsArticle[]);
        } else {
          setError('Unable to load news. Make sure the API server is running on port 3002.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
    const interval = setInterval(fetchNews, 5 * 60 * 1000); // Refresh every 5 minutes
    return () => clearInterval(interval);
  }, []);

  // Fetch feed health
  useEffect(() => {
    const fetchFeedHealth = async () => {
      try {
        const response = await fetch('http://localhost:3002/api/news/feed-health');
        if (!response.ok) throw new Error('Failed to fetch feed health');
        const data = await response.json();
        setFeedHealth(data.feeds || []);
      } catch (err) {
        console.error('Error fetching feed health:', err);
        const cached = (CACHED_FEED_HEALTH as any)?.feeds;
        if (Array.isArray(cached) && cached.length > 0) {
          setFeedHealth(cached as FeedHealth[]);
        }
      }
    };

    fetchFeedHealth();
    const interval = setInterval(fetchFeedHealth, 2 * 60 * 1000); // Refresh every 2 minutes
    return () => clearInterval(interval);
  }, []);

  // Fetch sentiment summary
  useEffect(() => {
    const fetchSentimentSummary = async () => {
      try {
        const response = await fetch('http://localhost:3002/api/news/sentiment-summary?hours=24');
        if (!response.ok) throw new Error('Failed to fetch sentiment summary');
        const data = await response.json();
        setSentimentSummary(data.summary);
      } catch (err) {
        console.error('Error fetching sentiment summary:', err);
        const cached = (CACHED_SENTIMENT_SUMMARY as any)?.summary;
        if (cached) {
          setSentimentSummary(cached as SentimentSummary);
        }
      }
    };

    fetchSentimentSummary();
    const interval = setInterval(fetchSentimentSummary, 5 * 60 * 1000); // Refresh every 5 minutes
    return () => clearInterval(interval);
  }, []);

  // Handle search
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await fetch(`http://localhost:3002/api/news/search/query?q=${encodeURIComponent(searchQuery)}&limit=10`);
      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      setSearchResults(data.articles || []);
    } catch (err) {
      console.error('Error searching:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Newspaper className="h-8 w-8 text-blue-600" />
            News RSS Monitor Dashboard
          </h1>
          <p className="mt-2 text-gray-600">
            Real-time Delhi political news with AI sentiment analysis
          </p>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-8 rounded-lg bg-red-50 border border-red-200 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900">API Server Not Running</h3>
                <p className="mt-1 text-sm text-red-700">{error}</p>
                <code className="mt-2 block bg-red-100 px-3 py-2 rounded text-sm">
                  cd server && node api-server.js
                </code>
              </div>
            </div>
          </div>
        )}

        {/* Sentiment Summary Cards */}
        {sentimentSummary && (
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Articles</p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">{sentimentSummary.total_articles}</p>
                </div>
                <Newspaper className="h-8 w-8 text-blue-600" />
              </div>
              <p className="mt-2 text-xs text-gray-500">Last 24 hours</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Positive</p>
                  <p className="mt-1 text-3xl font-bold text-green-600">{sentimentSummary.positive_pct}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
              <p className="mt-2 text-xs text-gray-500">Avg confidence: {sentimentSummary.avg_confidence}%</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Neutral</p>
                  <p className="mt-1 text-3xl font-bold text-yellow-600">{sentimentSummary.neutral_pct}%</p>
                </div>
                <div className="h-8 w-8 rounded-full bg-yellow-100 flex items-center justify-center">
                  <span className="text-yellow-600 font-bold">—</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-500">Balanced sentiment</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Negative</p>
                  <p className="mt-1 text-3xl font-bold text-red-600">{sentimentSummary.negative_pct}%</p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-600" />
              </div>
              <p className="mt-2 text-xs text-gray-500">{sentimentSummary.source_count} sources</p>
            </motion.div>
          </div>
        )}

        {/* Search Bar */}
        <div className="mb-8">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search news articles... (e.g., 'Kejriwal', 'Delhi', 'BJP')"
                className="w-full rounded-lg border border-gray-300 pl-10 pr-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Search
            </button>
          </form>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="mt-4 rounded-lg bg-blue-50 border border-blue-200 p-4">
              <p className="font-semibold text-blue-900 mb-3">
                Found {searchResults.length} results for "{searchQuery}"
              </p>
              <div className="space-y-2">
                {searchResults.map((article) => (
                  <a
                    key={article.id}
                    href={article.article_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded bg-white p-3 hover:bg-blue-50 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 hover:text-blue-600">{article.title}</p>
                        <p className="text-sm text-gray-600 mt-1">{article.source_name}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${sentimentColors[article.sentiment]}`}>
                        {article.sentiment}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Latest News Articles */}
          <div className="lg:col-span-2">
            <div className="rounded-lg bg-white shadow-sm border border-gray-200">
              <div className="border-b border-gray-200 p-6">
                <h2 className="text-xl font-bold text-gray-900">Latest Articles</h2>
                <p className="mt-1 text-sm text-gray-600">
                  {articles.length} articles from Indian Express & NDTV
                </p>
              </div>

              <div className="divide-y divide-gray-200">
                {loading && (
                  <div className="p-8 text-center text-gray-500">
                    Loading real-time news...
                  </div>
                )}

                {!loading && articles.length === 0 && (
                  <div className="p-8 text-center text-gray-500">
                    No articles yet. RSS Monitor is collecting data...
                  </div>
                )}

                {articles.map((article, index) => (
                  <motion.article
                    key={article.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-6 hover:bg-gray-50 transition"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-medium text-gray-600">
                            {article.source_name}
                          </span>
                          <span className="text-gray-400">•</span>
                          <span className="text-sm text-gray-500 flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatTimeAgo(article.published_at)}
                          </span>
                        </div>

                        <a
                          href={article.article_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group"
                        >
                          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 flex items-start gap-2">
                            {article.title}
                            <ExternalLink className="h-4 w-4 mt-1 opacity-0 group-hover:opacity-100 transition" />
                          </h3>
                        </a>

                        {article.excerpt && (
                          <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                            {article.excerpt}
                          </p>
                        )}

                        <div className="mt-3 flex items-center gap-2">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${sentimentColors[article.sentiment]}`}>
                            {article.sentiment}
                          </span>
                          <span className="text-xs text-gray-500">
                            {article.sentiment_confidence}% confidence
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </div>

          {/* Feed Health Monitor */}
          <div className="lg:col-span-1">
            <div className="rounded-lg bg-white shadow-sm border border-gray-200">
              <div className="border-b border-gray-200 p-6">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Radio className="h-5 w-5 text-blue-600" />
                  Feed Health
                </h2>
                <p className="mt-1 text-sm text-gray-600">RSS feed monitoring status</p>
              </div>

              <div className="divide-y divide-gray-200">
                {feedHealth.map((feed) => (
                  <div key={feed.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm truncate">
                          {feed.name}
                        </p>
                        {feed.lastFetchAt && (
                          <p className="text-xs text-gray-500 mt-1">
                            Last fetch: {formatTimeAgo(feed.lastFetchAt)}
                          </p>
                        )}
                        {feed.lastError && (
                          <p className="text-xs text-red-600 mt-1">
                            Error: {feed.lastError}
                          </p>
                        )}
                        {feed.stats && (
                          <div className="mt-2 flex items-center gap-3 text-xs text-gray-600">
                            <span>New: {feed.stats.newArticles || 0}</span>
                            <span>Dup: {feed.stats.duplicates || 0}</span>
                            <span>Filter: {feed.stats.filtered || 0}</span>
                          </div>
                        )}
                      </div>
                      <div className="shrink-0">
                        {feed.consecutiveFailures === 0 ? (
                          <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                            ✓ Healthy
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                            ✗ Error
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* API Endpoints Info */}
            <div className="mt-6 rounded-lg bg-blue-50 border border-blue-200 p-4">
              <h3 className="font-semibold text-blue-900 mb-2">Available API Endpoints</h3>
              <ul className="space-y-1 text-sm text-blue-700">
                <li>• GET /api/news</li>
                <li>• GET /api/news/:id</li>
                <li>• GET /api/news/search/query</li>
                <li>• GET /api/news/sentiment-summary</li>
                <li>• GET /api/news/feed-health</li>
                <li>• GET /api/news/sources/stats</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
