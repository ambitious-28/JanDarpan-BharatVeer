/**
 * YouTube Monitor Service
 *
 * Monitors YouTube for political content using YouTube Data API v3
 * Fetches videos and comments based on configured search queries
 */

import { google } from 'googleapis';
import { processYouTubeComment } from './youtube-processor.js';
import { YOUTUBE_SEARCH_QUERIES, YOUTUBE_CONFIG } from '../config/youtube-channels.config.js';
import cron from 'node-cron';

// YouTube client instance (lazy-loaded)
let youtubeClient = null;

/**
 * Get YouTube API client (lazy initialization)
 */
function getYouTubeClient() {
  if (!youtubeClient) {
    youtubeClient = google.youtube({
      version: 'v3',
      auth: process.env.YOUTUBE_API_KEY
    });
  }
  return youtubeClient;
}

// Track quota usage and query statistics
let quotaUsedToday = 0;
let quotaResetDate = new Date().toDateString();
const queryStats = new Map();

/**
 * Check and reset quota tracking if new day
 */
function checkQuotaReset() {
  const today = new Date().toDateString();
  if (today !== quotaResetDate) {
    quotaUsedToday = 0;
    quotaResetDate = today;
    console.log('🔄 YouTube API quota reset for new day');
  }
}

/**
 * Track API quota usage
 * @param {number} units - API units consumed
 */
function trackQuota(units) {
  checkQuotaReset();
  quotaUsedToday += units;

  const remaining = YOUTUBE_CONFIG.quotaLimit - quotaUsedToday;
  if (quotaUsedToday > YOUTUBE_CONFIG.quotaLimit * 0.8) {
    console.warn(`⚠️  YouTube API quota at ${((quotaUsedToday / YOUTUBE_CONFIG.quotaLimit) * 100).toFixed(1)}% (${remaining} units remaining)`);
  }
}

/**
 * Search for videos matching a query
 *
 * @param {string} query - Search query string
 * @param {number} maxResults - Maximum number of videos to return
 * @returns {Promise<Array>} - Array of video objects
 */
async function searchVideos(query, maxResults = 10) {
  try {
    // Calculate publishedAfter date (last 7 days)
    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - YOUTUBE_CONFIG.videoDaysBack);

    const youtube = getYouTubeClient();
    const response = await youtube.search.list({
      part: 'id,snippet',
      q: query,
      type: 'video',
      maxResults: maxResults,
      order: YOUTUBE_CONFIG.videoRelevanceOrder,
      regionCode: YOUTUBE_CONFIG.regionCode,
      relevanceLanguage: YOUTUBE_CONFIG.relevanceLanguage,
      publishedAfter: daysAgo.toISOString(),
      safeSearch: 'none'
    });

    // Track quota (search.list costs 100 units)
    trackQuota(100);

    const videos = response.data.items.map(item => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      publishedAt: item.snippet.publishedAt,
      thumbnailUrl: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
      description: item.snippet.description
    }));

    return videos;
  } catch (error) {
    if (error.code === 403 && error.message?.includes('quota')) {
      console.error('❌ YouTube API quota exceeded:', error.message);
      throw new Error('QUOTA_EXCEEDED');
    } else if (error.code === 429) {
      console.error('❌ YouTube API rate limit hit:', error.message);
      throw new Error('RATE_LIMIT');
    } else {
      console.error('❌ Error searching YouTube videos:', error.message);
      throw error;
    }
  }
}

/**
 * Get comment threads for a video
 *
 * @param {string} videoId - YouTube video ID
 * @param {number} maxResults - Maximum number of comment threads to return
 * @returns {Promise<Array>} - Array of comment thread objects
 */
async function getCommentThreads(videoId, maxResults = 50) {
  try {
    const youtube = getYouTubeClient();
    const response = await youtube.commentThreads.list({
      part: 'snippet',
      videoId: videoId,
      maxResults: maxResults,
      order: YOUTUBE_CONFIG.commentOrder,
      textFormat: YOUTUBE_CONFIG.commentTextFormat
    });

    // Track quota (commentThreads.list costs 1 unit)
    trackQuota(1);

    // Return raw comment threads (filter out items without topLevelComment)
    const commentThreads = response.data.items.filter(item => item.snippet?.topLevelComment);

    return commentThreads;
  } catch (error) {
    // Handle videos with comments disabled
    if (error.code === 403 && error.message?.includes('disabled')) {
      console.log(`   ℹ️  Comments disabled for video ${videoId}`);
      return [];
    } else if (error.code === 404) {
      console.log(`   ℹ️  Video ${videoId} not found or deleted`);
      return [];
    } else if (error.code === 403 && error.message?.includes('quota')) {
      throw new Error('QUOTA_EXCEEDED');
    } else {
      console.error(`   ❌ Error fetching comments for video ${videoId}:`, error.message);
      return [];
    }
  }
}

/**
 * Fetch and process comments for a single search query
 *
 * @param {Object} queryConfig - Query configuration object
 * @returns {Promise<Object>} - { success, newComments, duplicates, filtered, errors, videosProcessed }
 */
async function fetchQueryComments(queryConfig) {
  const startTime = Date.now();

  try {
    console.log(`🔍 Processing query: "${queryConfig.query}" (${queryConfig.priority} priority)`);

    // Search for videos
    const videos = await searchVideos(queryConfig.query, queryConfig.maxVideos);
    console.log(`   Found ${videos.length} videos`);

    if (videos.length === 0) {
      return { success: true, newComments: 0, duplicates: 0, filtered: 0, errors: 0, videosProcessed: 0 };
    }

    let newComments = 0;
    let duplicates = 0;
    let filtered = 0;
    let errors = 0;
    let videosProcessed = 0;

    // Process each video
    for (const video of videos) {
      try {
        // Check quota before fetching comments
        checkQuotaReset();
        if (quotaUsedToday >= YOUTUBE_CONFIG.quotaLimit) {
          console.warn('⚠️  YouTube API quota limit reached, stopping query processing');
          break;
        }

        // Fetch comments for this video
        const comments = await getCommentThreads(video.videoId, queryConfig.maxCommentsPerVideo);
        console.log(`   📹 ${video.title.substring(0, 60)}... - ${comments.length} comments`);

        if (comments.length === 0) {
          continue;
        }

        videosProcessed++;

        // Process each comment thread
        for (const commentThread of comments) {
          try {
            // Pass raw comment thread and video to processor
            const result = await processYouTubeComment(commentThread, video, queryConfig);

            if (result.status === 'inserted') {
              newComments++;
            } else if (result.status === 'duplicate') {
              duplicates++;
            } else if (result.status === 'filtered') {
              filtered++;
            } else if (result.status === 'error') {
              errors++;
            }
          } catch (error) {
            console.error(`   ❌ Error processing comment:`, error.message);
            errors++;
          }
        }

        // Small delay between videos to avoid hitting rate limits
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        if (error.message === 'QUOTA_EXCEEDED' || error.message === 'RATE_LIMIT') {
          console.warn(`⚠️  Stopping query processing due to: ${error.message}`);
          break;
        }
        console.error(`   ❌ Error processing video ${video.videoId}:`, error.message);
        errors++;
      }
    }

    // Update query statistics
    const duration = Date.now() - startTime;
    queryStats.set(queryConfig.id, {
      lastFetchAt: new Date(),
      lastFetchDuration: duration,
      videosFound: videos.length,
      videosProcessed,
      newComments,
      duplicates,
      filtered,
      errors,
      consecutiveFailures: 0
    });

    console.log(`✅ "${queryConfig.query}": ${newComments} new, ${duplicates} duplicates, ${filtered} filtered, ${errors} errors (${duration}ms, ${videosProcessed} videos processed)`);

    return { success: true, newComments, duplicates, filtered, errors, videosProcessed };
  } catch (error) {
    console.error(`❌ Error processing query "${queryConfig.query}":`, error.message);

    // Update failure count
    const stats = queryStats.get(queryConfig.id) || { consecutiveFailures: 0 };
    stats.consecutiveFailures = (stats.consecutiveFailures || 0) + 1;
    stats.lastError = error.message;
    stats.lastErrorAt = new Date();
    queryStats.set(queryConfig.id, stats);

    return { success: false, error: error.message, newComments: 0, duplicates: 0, filtered: 0, errors: 1, videosProcessed: 0 };
  }
}

/**
 * Fetch all enabled YouTube search queries with concurrency control
 *
 * @returns {Promise<Object>} - { totalNew, totalDuplicates, totalFiltered, totalErrors, totalVideosProcessed }
 */
export async function fetchAllQueries() {
  console.log(`\n🎬 Starting YouTube monitoring cycle (${new Date().toISOString()})`);
  console.log(`📊 Current quota usage: ${quotaUsedToday} / ${YOUTUBE_CONFIG.quotaLimit} units (${((quotaUsedToday / YOUTUBE_CONFIG.quotaLimit) * 100).toFixed(1)}%)\n`);

  const enabledQueries = YOUTUBE_SEARCH_QUERIES.filter(query => query.enabled);

  // Process queries with concurrency limit
  const results = [];
  const maxConcurrent = YOUTUBE_CONFIG.maxConcurrentRequests || 3;

  for (let i = 0; i < enabledQueries.length; i += maxConcurrent) {
    // Check quota before processing next batch
    checkQuotaReset();
    if (quotaUsedToday >= YOUTUBE_CONFIG.quotaLimit) {
      console.warn('⚠️  YouTube API quota limit reached, stopping monitoring cycle');
      break;
    }

    const batch = enabledQueries.slice(i, i + maxConcurrent);
    const batchResults = await Promise.all(batch.map(query => fetchQueryComments(query)));
    results.push(...batchResults);

    // Delay between batches
    if (i + maxConcurrent < enabledQueries.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  // Calculate summary statistics
  const totalNew = results.reduce((sum, r) => sum + (r.newComments || 0), 0);
  const totalDuplicates = results.reduce((sum, r) => sum + (r.duplicates || 0), 0);
  const totalFiltered = results.reduce((sum, r) => sum + (r.filtered || 0), 0);
  const totalErrors = results.reduce((sum, r) => sum + (r.errors || 0), 0);
  const totalVideosProcessed = results.reduce((sum, r) => sum + (r.videosProcessed || 0), 0);

  console.log(`\n📊 YouTube monitoring cycle complete:`);
  console.log(`   ${totalNew} new comments, ${totalDuplicates} duplicates, ${totalFiltered} filtered, ${totalErrors} errors`);
  console.log(`   ${totalVideosProcessed} videos processed`);
  console.log(`   Quota used: ${quotaUsedToday} / ${YOUTUBE_CONFIG.quotaLimit} units (${((quotaUsedToday / YOUTUBE_CONFIG.quotaLimit) * 100).toFixed(1)}%)\n`);

  return { totalNew, totalDuplicates, totalFiltered, totalErrors, totalVideosProcessed };
}

/**
 * Get query health status for all configured queries
 *
 * @returns {Array<Object>} - Array of query health objects
 */
export function getQueryHealth() {
  const health = [];

  for (const query of YOUTUBE_SEARCH_QUERIES) {
    const stats = queryStats.get(query.id) || {
      lastFetchAt: null,
      consecutiveFailures: 0
    };

    health.push({
      id: query.id,
      query: query.query,
      enabled: query.enabled,
      priority: query.priority,
      status: stats.consecutiveFailures > 3 ? 'unhealthy' : 'healthy',
      lastFetchAt: stats.lastFetchAt,
      lastFetchDuration: stats.lastFetchDuration,
      consecutiveFailures: stats.consecutiveFailures,
      lastError: stats.lastError,
      stats: {
        videosFound: stats.videosFound,
        videosProcessed: stats.videosProcessed,
        newComments: stats.newComments,
        duplicates: stats.duplicates,
        filtered: stats.filtered,
        errors: stats.errors
      }
    });
  }

  return health;
}

/**
 * Get current quota usage information
 *
 * @returns {Object} - Quota usage information
 */
export function getQuotaInfo() {
  checkQuotaReset();

  return {
    quotaUsed: quotaUsedToday,
    quotaLimit: YOUTUBE_CONFIG.quotaLimit,
    quotaRemaining: YOUTUBE_CONFIG.quotaLimit - quotaUsedToday,
    percentageUsed: ((quotaUsedToday / YOUTUBE_CONFIG.quotaLimit) * 100).toFixed(1),
    resetDate: quotaResetDate,
    estimatedCyclesRemaining: Math.floor((YOUTUBE_CONFIG.quotaLimit - quotaUsedToday) / YOUTUBE_CONFIG.estimatedQuotaPerCycle)
  };
}

/**
 * Initialize YouTube monitoring with cron jobs
 * Starts monitoring immediately and schedules periodic fetches
 */
export function startYouTubeMonitoring() {
  console.log('🎯 Initializing YouTube monitoring service...');

  // Verify API key is configured
  if (!process.env.YOUTUBE_API_KEY) {
    console.error('❌ YOUTUBE_API_KEY environment variable not set!');
    console.error('   Please add YOUTUBE_API_KEY to your .env file');
    return;
  }

  // Run first fetch after short delay to allow server to fully initialize
  setTimeout(() => {
    fetchAllQueries().catch(error => {
      console.error('❌ Error in initial YouTube fetch:', error);
    });
  }, 10000); // 10 second delay

  // Schedule periodic fetches based on config
  const interval = YOUTUBE_CONFIG.pollingIntervalMinutes;
  const cronExpression = `*/${interval} * * * *`; // Every N minutes

  cron.schedule(cronExpression, () => {
    console.log('⏰ YouTube monitoring cycle triggered...');
    fetchAllQueries().catch(error => {
      console.error('❌ Error in scheduled YouTube fetch:', error);
    });
  });

  const enabledCount = YOUTUBE_SEARCH_QUERIES.filter(q => q.enabled).length;

  console.log('✅ YouTube monitoring service started');
  console.log(`   - ${enabledCount} search queries enabled`);
  console.log(`   - Polling interval: every ${interval} minutes`);
  console.log(`   - Daily quota limit: ${YOUTUBE_CONFIG.quotaLimit} units`);
  console.log(`   - Estimated cycles per day: ${YOUTUBE_CONFIG.maxCyclesPerDay}\n`);
}

export default {
  fetchAllQueries,
  getQueryHealth,
  getQuotaInfo,
  startYouTubeMonitoring
};
