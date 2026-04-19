import { motion } from 'framer-motion';
import { Clock3, Newspaper } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import CACHED_NEWS_FEED from '@/data/cache/news-feed.json';

interface NewsArticle {
  id: number;
  title: string;
  source_name: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  published_at: string;
  article_url: string;
  excerpt?: string;
}

const sentimentTone = {
  positive: 'bg-green-100 text-green-700',
  neutral: 'bg-yellow-100 text-yellow-700',
  negative: 'bg-red-100 text-red-700',
};

// Note: sentimentDisplay values will be translated at render time via t()

// Format time ago
const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
};

export const PoliticalNewsFeed = () => {
  const { t } = useLanguage();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await fetch('http://localhost:3002/api/news?limit=6&sort=published_at&order=DESC');

        if (!response.ok) {
          throw new Error('Failed to fetch news');
        }

        const data = await response.json();
        setArticles(data.articles || []);
        setError(null);
      } catch (err) {
        console.error('Error fetching news:', err);
        console.warn('[Cache] Using cached data for PoliticalNewsFeed');
        setArticles((CACHED_NEWS_FEED as any).articles || []);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();

    // Refresh news every 5 minutes
    const interval = setInterval(fetchNews, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const visibleNews = articles.slice(0, 4);

  return (
    <section className="bg-white p-4 sm:p-5 lg:col-span-2">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-[var(--gov-navy)]">
          {t('Political News Monitoring')}
          {!loading && articles.length > 0 && (
            <span className="ml-2 text-sm font-normal text-green-600">● {t('Live')}</span>
          )}
        </h2>
        <Newspaper className="h-5 w-5 text-[var(--gov-saffron)]" />
      </div>

      <div className="max-h-[420px] overflow-y-auto border-y border-gray-200">
        {loading && (
          <div className="py-8 text-center text-gray-500">
            <div className="mb-2">{t('Loading real-time news...')}</div>
            <div className="text-xs text-gray-400">{t('Fetching from News RSS Monitor')}</div>
          </div>
        )}

        {error && (
          <div className="py-8 text-center">
            <div className="text-red-600">{error}</div>
            <div className="mt-2 text-xs text-gray-500">
              Run: <code className="bg-gray-100 px-2 py-1 rounded">node server/api-server.js</code>
            </div>
          </div>
        )}

        {!loading && !error && articles.length === 0 && (
          <div className="py-8 text-center text-gray-500">
            {t('No articles found. RSS Monitor is collecting data...')}
          </div>
        )}

        {!loading && !error && visibleNews.map((item, index) => (
          <motion.article
            key={item.id}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.3, delay: index * 0.06 }}
            className="flex items-start gap-4 border-b border-gray-200 py-4 transition hover:bg-gray-50"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50">
              <Newspaper className="h-5 w-5 text-blue-600" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-500">{item.source_name}</p>
              <a
                href={item.article_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block text-base font-semibold leading-snug text-gray-800 hover:text-blue-600 sm:text-lg"
              >
                {item.title}
              </a>
              {item.excerpt && (
                <p className="mt-1 text-sm text-gray-600 line-clamp-2">{item.excerpt}</p>
              )}
              <p className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--gov-muted)]">
                <Clock3 className="h-3.5 w-3.5" />
                {formatTimeAgo(item.published_at)}
              </p>
            </div>

            <span className={`mt-1 shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${sentimentTone[item.sentiment]}`}>
              {t(item.sentiment.charAt(0).toUpperCase() + item.sentiment.slice(1))}
            </span>
          </motion.article>
        ))}
      </div>
    </section>
  );
};
