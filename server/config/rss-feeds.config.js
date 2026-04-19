/**
 * RSS Feeds Configuration
 *
 * Centralized configuration for all Indian news RSS feeds
 * No API keys needed - RSS feeds are publicly accessible
 */

export const RSS_FEEDS = [
  // Times of India - DISABLED (404 errors, URLs changed)
  {
    id: 'toi-politics',
    name: 'Times of India - Politics',
    url: 'https://timesofindia.indiatimes.com/rss/politics',
    pollIntervalMinutes: 30,
    priority: 'high',
    enabled: false, // Disabled - returns 404
  },
  {
    id: 'toi-delhi',
    name: 'Times of India - Delhi',
    url: 'https://timesofindia.indiatimes.com/rssfeeds/delhi.cms',
    pollIntervalMinutes: 30,
    priority: 'high',
    enabled: false, // Disabled - returns 404
  },

  // NDTV - Working ✅
  {
    id: 'ndtv-latest',
    name: 'NDTV - Latest News',
    url: 'https://feeds.feedburner.com/NDTV-LatestNews',
    pollIntervalMinutes: 30,
    priority: 'high',
    enabled: true,
  },
  {
    id: 'ndtv-india',
    name: 'NDTV - India News',
    url: 'https://feeds.feedburner.com/ndtv/Txef',
    pollIntervalMinutes: 30,
    priority: 'high',
    enabled: false, // Disabled - returns 404
  },

  // Indian Express - Working ✅
  {
    id: 'ie-politics',
    name: 'Indian Express - Politics',
    url: 'https://indianexpress.com/section/politics/feed/',
    pollIntervalMinutes: 60,
    priority: 'medium',
    enabled: true,
  },
  {
    id: 'ie-delhi',
    name: 'Indian Express - Delhi',
    url: 'https://indianexpress.com/section/cities/feed/',
    pollIntervalMinutes: 60,
    priority: 'medium',
    enabled: true,
  },
  {
    id: 'ie-india',
    name: 'Indian Express - India',
    url: 'https://indianexpress.com/section/india/feed/',
    pollIntervalMinutes: 60,
    priority: 'medium',
    enabled: true,
  },

  // Hindustan Times - Working ✅
  {
    id: 'ht-delhi',
    name: 'Hindustan Times - Delhi',
    url: 'https://www.hindustantimes.com/feeds/rss/delhi-news/rssfeed.xml',
    pollIntervalMinutes: 60,
    priority: 'medium',
    enabled: true,
  },
  {
    id: 'ht-india',
    name: 'Hindustan Times - India',
    url: 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml',
    pollIntervalMinutes: 60,
    priority: 'medium',
    enabled: true,
  },

  // The Hindu - NEW ✅
  {
    id: 'hindu-news',
    name: 'The Hindu - News',
    url: 'https://www.thehindu.com/news/national/feeder/default.rss',
    pollIntervalMinutes: 60,
    priority: 'low',
    enabled: true,
  },
];

export const POLLING_CONFIG = {
  defaultIntervalMinutes: 30,
  retryAttempts: 3,
  retryDelayMs: 5000,
  requestTimeoutMs: 10000,
  maxConcurrentFeeds: 3,
  userAgent: 'AIsentimentIntelligencePlatform/1.0 (Political Intelligence Monitoring)',
};

export const KEYWORDS = {
  // Delhi-related keywords for filtering
  delhiRelated: [
    'delhi', 'aap', 'aam aadmi party', 'kejriwal', 'arvind kejriwal',
    'bjp delhi', 'congress delhi', 'assembly election', 'mla', 'sisodia',
    'manish sisodia', 'atishi', 'saurabh bharadwaj'
  ],

  // Political parties
  parties: [
    'aap', 'bjp', 'congress', 'inc',
    'aam aadmi party', 'bharatiya janata party', 'indian national congress'
  ],

  // Politicians
  politicians: [
    'kejriwal', 'arvind kejriwal',
    'modi', 'narendra modi',
    'amit shah',
    'manish sisodia',
    'atishi',
    'saurabh bharadwaj',
    'rahul gandhi',
    'manoj tiwari'
  ],
};
