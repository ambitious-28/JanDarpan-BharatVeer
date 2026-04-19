/**
 * YouTube Search Queries Configuration
 *
 * Centralized configuration for YouTube comment monitoring
 * No API keys needed in this file - API key is in .env
 */

export const YOUTUBE_SEARCH_QUERIES = [
  {
    id: 'delhi-aap',
    query: 'Delhi AAP',
    enabled: true,
    priority: 'high',
    maxVideos: 10,
    maxCommentsPerVideo: 50,
  },
  {
    id: 'delhi-bjp',
    query: 'Delhi BJP',
    enabled: true,
    priority: 'high',
    maxVideos: 10,
    maxCommentsPerVideo: 50,
  },
  {
    id: 'kejriwal-news',
    query: 'Arvind Kejriwal',
    enabled: true,
    priority: 'medium',
    maxVideos: 10,
    maxCommentsPerVideo: 50,
  },
  {
    id: 'delhi-elections',
    query: 'Delhi Assembly Elections',
    enabled: true,
    priority: 'medium',
    maxVideos: 10,
    maxCommentsPerVideo: 50,
  },
  {
    id: 'delhi-politics',
    query: 'Delhi politics news',
    enabled: true,
    priority: 'low',
    maxVideos: 10,
    maxCommentsPerVideo: 50,
  },
];

export const YOUTUBE_CONFIG = {
  // API quota management (10,000 units/day)
  quotaLimit: 10000,
  estimatedQuotaPerCycle: 600, // 100 (search) + 500 (comments)
  maxCyclesPerDay: 16, // Conservative: 16 cycles = 9,600 units

  // Polling intervals
  pollingIntervalMinutes: 90, // Every 90 minutes = 16 cycles/day

  // Video filters
  videoDaysBack: 7, // Only videos from last 7 days
  videoRelevanceOrder: 'relevance', // Order by: relevance, date, viewCount
  videoType: 'video', // Filter: video, channel, playlist
  regionCode: 'IN', // India
  relevanceLanguage: 'en', // English (also catches Hindi content)

  // Comment fetching
  commentOrder: 'relevance', // Order by: relevance, time
  commentMaxResults: 50, // Per video
  commentTextFormat: 'plainText', // plainText or html

  // Rate limiting
  requestDelayMs: 100, // Delay between API calls
  maxConcurrentRequests: 3, // Process 3 videos at a time
  retryAttempts: 3,
  retryDelayMs: 5000,
  requestTimeoutMs: 10000,
};

// Reuse existing keywords from RSS config for Delhi filtering
export const YOUTUBE_KEYWORDS = {
  delhiRelated: [
    'delhi', 'aap', 'aam aadmi party', 'kejriwal', 'arvind kejriwal',
    'bjp delhi', 'congress delhi', 'assembly election', 'mla', 'sisodia',
    'manish sisodia', 'atishi', 'saurabh bharadwaj', 'delhi government',
    'delhi cm', 'delhi politics', 'नई दिल्ली', 'दिल्ली'
  ],
};
