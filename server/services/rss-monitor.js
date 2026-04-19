/**
 * RSS Monitor Service
 *
 * Core RSS fetching and parsing logic with cron-based scheduling
 * Monitors Indian news sources for political content
 */

import Parser from 'rss-parser';
import { processArticle } from './article-processor.js';
import { RSS_FEEDS, POLLING_CONFIG } from '../config/rss-feeds.config.js';
import cron from 'node-cron';

const parser = new Parser({
  timeout: POLLING_CONFIG.requestTimeoutMs,
  headers: {
    'User-Agent': POLLING_CONFIG.userAgent,
  },
});

// Track feed health statistics
const feedStats = new Map();

/**
 * Fetch articles from a single RSS feed
 *
 * @param {Object} feedConfig - Feed configuration object
 * @returns {Promise<Object>} - { success, newArticles, duplicates, errors }
 */
async function fetchFeed(feedConfig) {
  const startTime = Date.now();

  try {
    console.log(`📰 Fetching ${feedConfig.name}...`);

    const feed = await parser.parseURL(feedConfig.url);

    let newArticles = 0;
    let duplicates = 0;
    let filtered = 0;
    let errors = 0;

    for (const item of feed.items) {
      try {
        const result = await processArticle(item, feedConfig);

        if (result.status === 'inserted') {
          newArticles++;
        } else if (result.status === 'duplicate') {
          duplicates++;
        } else if (result.status === 'filtered') {
          filtered++;
        } else if (result.status === 'error') {
          errors++;
        }
      } catch (error) {
        console.error(`   ❌ Error processing article: ${item.title}`, error.message);
        errors++;
      }
    }

    // Update feed statistics
    const duration = Date.now() - startTime;
    feedStats.set(feedConfig.id, {
      lastFetchAt: new Date(),
      lastFetchDuration: duration,
      totalItems: feed.items.length,
      newArticles,
      duplicates,
      filtered,
      errors,
      consecutiveFailures: 0,
    });

    console.log(`✅ ${feedConfig.name}: ${newArticles} new, ${duplicates} duplicates, ${filtered} filtered, ${errors} errors (${duration}ms)`);

    return { success: true, newArticles, duplicates, filtered, errors };
  } catch (error) {
    console.error(`❌ Error fetching ${feedConfig.name}:`, error.message);

    // Update failure count
    const stats = feedStats.get(feedConfig.id) || { consecutiveFailures: 0 };
    stats.consecutiveFailures = (stats.consecutiveFailures || 0) + 1;
    stats.lastError = error.message;
    stats.lastErrorAt = new Date();
    feedStats.set(feedConfig.id, stats);

    return { success: false, error: error.message };
  }
}

/**
 * Fetch all enabled RSS feeds with concurrency control
 *
 * @returns {Promise<Object>} - { totalNew, totalDuplicates, totalFiltered, totalErrors }
 */
export async function fetchAllFeeds() {
  console.log(`\n🚀 Starting RSS feed polling cycle (${new Date().toISOString()})`);

  const enabledFeeds = RSS_FEEDS.filter(feed => feed.enabled);

  // Fetch feeds with concurrency limit
  const results = [];
  for (let i = 0; i < enabledFeeds.length; i += POLLING_CONFIG.maxConcurrentFeeds) {
    const batch = enabledFeeds.slice(i, i + POLLING_CONFIG.maxConcurrentFeeds);
    const batchResults = await Promise.all(batch.map(feed => fetchFeed(feed)));
    results.push(...batchResults);
  }

  // Calculate summary statistics
  const totalNew = results.reduce((sum, r) => sum + (r.newArticles || 0), 0);
  const totalDuplicates = results.reduce((sum, r) => sum + (r.duplicates || 0), 0);
  const totalFiltered = results.reduce((sum, r) => sum + (r.filtered || 0), 0);
  const totalErrors = results.reduce((sum, r) => sum + (r.errors || 0), 0);

  console.log(`\n📊 Polling cycle complete: ${totalNew} new articles, ${totalDuplicates} duplicates, ${totalFiltered} filtered, ${totalErrors} errors\n`);

  return { totalNew, totalDuplicates, totalFiltered, totalErrors };
}

/**
 * Get feed health status for all configured feeds
 *
 * @returns {Array<Object>} - Array of feed health objects
 */
export function getFeedHealth() {
  const health = [];

  for (const feed of RSS_FEEDS) {
    const stats = feedStats.get(feed.id) || {
      lastFetchAt: null,
      consecutiveFailures: 0,
    };

    health.push({
      id: feed.id,
      name: feed.name,
      enabled: feed.enabled,
      status: stats.consecutiveFailures > 3 ? 'unhealthy' : 'healthy',
      lastFetchAt: stats.lastFetchAt,
      lastFetchDuration: stats.lastFetchDuration,
      consecutiveFailures: stats.consecutiveFailures,
      lastError: stats.lastError,
      stats: {
        totalItems: stats.totalItems,
        newArticles: stats.newArticles,
        duplicates: stats.duplicates,
        filtered: stats.filtered,
        errors: stats.errors,
      },
    });
  }

  return health;
}

/**
 * Initialize RSS monitoring with cron jobs
 * Starts monitoring immediately and schedules periodic fetches
 */
export function startRSSMonitoring() {
  console.log('🎯 Initializing RSS monitoring service...');

  // Run immediately on startup
  fetchAllFeeds();

  // Schedule high-priority feeds: every 30 minutes
  cron.schedule('*/30 * * * *', () => {
    console.log('⏰ High-priority feed polling triggered...');
    const highPriorityFeeds = RSS_FEEDS.filter(f => f.priority === 'high' && f.enabled);
    highPriorityFeeds.forEach(feed => fetchFeed(feed));
  });

  // Schedule medium-priority feeds: every 60 minutes
  cron.schedule('0 * * * *', () => {
    console.log('⏰ Medium-priority feed polling triggered...');
    const mediumPriorityFeeds = RSS_FEEDS.filter(f => f.priority === 'medium' && f.enabled);
    mediumPriorityFeeds.forEach(feed => fetchFeed(feed));
  });

  const highCount = RSS_FEEDS.filter(f => f.priority === 'high' && f.enabled).length;
  const mediumCount = RSS_FEEDS.filter(f => f.priority === 'medium' && f.enabled).length;

  console.log('✅ RSS monitoring service started');
  console.log(`   - ${highCount} high-priority feeds (every 30 min)`);
  console.log(`   - ${mediumCount} medium-priority feeds (every 60 min)`);
  console.log(`   - Total: ${RSS_FEEDS.length} feeds configured\n`);
}

export default {
  fetchAllFeeds,
  getFeedHealth,
  startRSSMonitoring,
};
