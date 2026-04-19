/**
 * Apify Social Media Scraper Service
 * Scrapes Twitter, Instagram, and other platforms for political sentiment analysis
 */

import { pool } from '../api-server.js';
import { analyzeSentiment } from './sentiment-analyzer.js';

const APIFY_BASE_URL = 'https://api.apify.com/v2';

// Get token at runtime to ensure dotenv has loaded
function getApifyToken() {
  return process.env.APIFY_API_TOKEN;
}

// Actor IDs for different scrapers (updated to working actors)
const ACTORS = {
  twitter: 'apidojo/tweet-scraper',
  instagram: 'apify/instagram-scraper',
  facebook: 'apify/facebook-posts-scraper',
  reddit: 'trudax/reddit-scraper'
};

// Search queries for Delhi politics
const SEARCH_QUERIES = {
  twitter: [
    'Delhi BJP',
    'Delhi AAP',
    'Arvind Kejriwal',
    'Delhi politics',
    'Delhi CM',
    'Delhi Assembly'
  ],
  instagram: [
    'delhipolitics',
    'bjpdelhi',
    'aabordelhi',
    'kejriwal'
  ]
};

/**
 * Run an Apify actor and get results
 */
async function runActor(actorId, input) {
  const token = getApifyToken();
  if (!token || token === 'your_apify_token_here') {
    console.log('⚠️ Apify API token not configured');
    return [];
  }

  try {
    // Start the actor run (replace / with ~ in actor ID for URL)
    const urlActorId = actorId.replace('/', '~');
    const runResponse = await fetch(
      `${APIFY_BASE_URL}/acts/${urlActorId}/runs?token=${token}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
      }
    );

    if (!runResponse.ok) {
      console.error('Failed to start Apify actor:', runResponse.status);
      return [];
    }

    const runData = await runResponse.json();
    const runId = runData.data.id;

    console.log(`   🚀 Started Apify run: ${runId}`);

    // Wait for the run to complete (poll every 5 seconds, max 2 minutes)
    let attempts = 0;
    const maxAttempts = 24;

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 5000));

      const statusResponse = await fetch(
        `${APIFY_BASE_URL}/actor-runs/${runId}?token=${token}`
      );
      const statusData = await statusResponse.json();

      if (statusData.data.status === 'SUCCEEDED') {
        // Get the results from the dataset
        const datasetId = statusData.data.defaultDatasetId;
        const resultsResponse = await fetch(
          `${APIFY_BASE_URL}/datasets/${datasetId}/items?token=${token}`
        );
        const results = await resultsResponse.json();
        return results;
      }

      if (statusData.data.status === 'FAILED' || statusData.data.status === 'ABORTED') {
        console.error('Apify run failed:', statusData.data.status);
        return [];
      }

      attempts++;
    }

    console.error('Apify run timed out');
    return [];
  } catch (error) {
    console.error('Error running Apify actor:', error);
    return [];
  }
}

/**
 * Scrape Twitter for Delhi political content
 */
export async function scrapeTwitter() {
  console.log('🐦 Starting Twitter scrape via Apify...');

  const allTweets = [];

  for (const query of SEARCH_QUERIES.twitter) {
    console.log(`   🔍 Searching: "${query}"`);

    // Input format for apidojo/tweet-scraper
    const input = {
      startUrls: [],
      searchTerms: [query],
      twitterHandles: [],
      maxItems: 30,
      sort: 'Latest',
      tweetLanguage: 'en',
      addUserInfo: true,
      proxyConfig: { useApifyProxy: true }
    };

    const tweets = await runActor(ACTORS.twitter, input);
    allTweets.push(...tweets);

    // Rate limit between queries
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log(`   ✅ Fetched ${allTweets.length} tweets`);
  return allTweets;
}

/**
 * Scrape Instagram for Delhi political content
 */
export async function scrapeInstagram() {
  console.log('📸 Starting Instagram scrape via Apify...');

  // Input format for apify/instagram-scraper
  const input = {
    search: SEARCH_QUERIES.instagram[0], // Search one hashtag at a time
    searchType: 'hashtag',
    searchLimit: 20,
    resultsLimit: 50,
    directUrls: [],
    resultsType: 'posts'
  };

  const posts = await runActor(ACTORS.instagram, input);
  console.log(`   ✅ Fetched ${posts.length} Instagram posts`);

  return posts;
}

/**
 * Process and store Twitter data
 */
async function processTwitterData(tweets) {
  let newCount = 0;
  let duplicateCount = 0;

  // Filter out non-tweet objects (like noResults indicators)
  const validTweets = tweets.filter(t => !t.noResults && (t.id || t.tweetId || t.id_str || t.rest_id));

  // Debug: log structure
  if (tweets.length > 0) {
    console.log(`   📋 Received ${tweets.length} items, ${validTweets.length} valid tweets`);
    if (validTweets.length > 0) {
      console.log('   📋 Tweet fields:', Object.keys(validTweets[0]).slice(0, 10).join(', '));
    } else if (tweets[0]) {
      console.log('   ⚠️ First item fields:', Object.keys(tweets[0]).join(', '));
    }
  }

  for (const tweet of validTweets) {
    try {
      // Try various field names used by different Twitter scrapers
      const tweetId = tweet.id || tweet.tweetId || tweet.id_str || tweet.rest_id;
      if (!tweetId) continue;

      // Check for duplicate
      const existingCheck = await pool.query(
        'SELECT id FROM social_media_mentions WHERE platform = $1 AND post_id = $2',
        ['twitter', tweetId]
      );

      if (existingCheck.rows.length > 0) {
        duplicateCount++;
        continue;
      }

      const content = tweet.text || tweet.fullText || tweet.full_text || tweet.tweetText || tweet.rawContent || '';
      if (!content || content.length < 10) {
        console.log(`   ⚠️ Tweet ${tweetId} content too short: "${content?.substring(0, 20)}..."`);
        continue;
      }

      // Analyze sentiment
      const sentimentResult = await analyzeSentiment(content);
      const tweetUrl = tweet.url || `https://twitter.com/i/status/${tweetId}`;

      // Extract hashtags from tweet
      const hashtags = tweet.hashtags ||
        (tweet.entities?.hashtags?.map(h => h.text) || []);

      // Insert into database (matching existing schema)
      await pool.query(`
        INSERT INTO social_media_mentions (
          platform, post_id, post_url, content,
          author_handle, author_name, author_followers,
          likes_count, shares_count, comments_count, views_count,
          sentiment, sentiment_confidence, sentiment_details,
          hashtags, posted_at, fetched_at, analyzed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW())
      `, [
        'twitter',
        tweetId,
        tweetUrl,
        content,
        tweet.author?.userName || tweet.user?.screen_name || tweet.username || 'unknown',
        tweet.author?.name || tweet.user?.name || tweet.name || 'Unknown',
        tweet.author?.followers || tweet.user?.followers_count || 0,
        tweet.likeCount || tweet.favorite_count || tweet.likes || 0,
        tweet.retweetCount || tweet.retweet_count || tweet.retweets || 0,
        tweet.replyCount || tweet.reply_count || tweet.replies || 0,
        tweet.viewCount || tweet.views || 0,
        sentimentResult.sentiment || sentimentResult.label || 'neutral',
        sentimentResult.confidence || 0.5,
        JSON.stringify(sentimentResult),
        hashtags,
        tweet.createdAt ? new Date(tweet.createdAt) : new Date()
      ]);

      newCount++;
      console.log(`   ✅ Stored tweet: ${content.substring(0, 50)}... (${sentimentResult.sentiment || sentimentResult.label})`);

    } catch (error) {
      console.error('Error processing tweet:', error.message);
    }
  }

  return { newCount, duplicateCount };
}

/**
 * Process and store Instagram data
 */
async function processInstagramData(posts) {
  let newCount = 0;
  let duplicateCount = 0;

  for (const post of posts) {
    try {
      const postId = post.id || post.shortCode || post.code;
      if (!postId) continue;

      // Check for duplicate
      const existingCheck = await pool.query(
        'SELECT id FROM social_media_mentions WHERE platform = $1 AND post_id = $2',
        ['instagram', postId]
      );

      if (existingCheck.rows.length > 0) {
        duplicateCount++;
        continue;
      }

      const content = post.caption || post.text || post.alt || '';
      if (!content || content.length < 10) continue;

      // Analyze sentiment
      const sentimentResult = await analyzeSentiment(content);
      const postUrl = post.url || `https://instagram.com/p/${post.shortCode || postId}`;

      // Extract hashtags from post
      const hashtags = post.hashtags ||
        (content.match(/#\w+/g)?.map(h => h.replace('#', '')) || []);

      // Insert into database (matching existing schema)
      await pool.query(`
        INSERT INTO social_media_mentions (
          platform, post_id, post_url, content,
          author_handle, author_name, author_followers,
          likes_count, shares_count, comments_count, views_count,
          sentiment, sentiment_confidence, sentiment_details,
          hashtags, posted_at, fetched_at, analyzed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW())
      `, [
        'instagram',
        postId,
        postUrl,
        content,
        post.ownerUsername || post.owner?.username || 'unknown',
        post.ownerFullName || post.owner?.fullName || 'Unknown',
        post.owner?.followersCount || 0,
        post.likesCount || post.likes || 0,
        0, // Instagram doesn't have shares
        post.commentsCount || post.comments || 0,
        post.videoViewCount || post.views || 0,
        sentimentResult.sentiment || sentimentResult.label || 'neutral',
        sentimentResult.confidence || 0.5,
        JSON.stringify(sentimentResult),
        hashtags,
        post.timestamp ? new Date(post.timestamp * 1000) : new Date()
      ]);

      newCount++;
      console.log(`   ✅ Stored Instagram post: ${content.substring(0, 50)}... (${sentimentResult.sentiment || sentimentResult.label})`);

    } catch (error) {
      console.error('Error processing Instagram post:', error.message);
    }
  }

  return { newCount, duplicateCount };
}

/**
 * Run full social media scraping cycle
 */
export async function runSocialMediaScrape() {
  console.log('\n📱 Starting social media scraping cycle...');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const token = getApifyToken();
  if (!token || token === 'your_apify_token_here') {
    console.log('⚠️ Apify API token not configured. Skipping social media scrape.');
    return;
  }

  try {
    // Scrape Twitter
    const tweets = await scrapeTwitter();
    if (tweets.length > 0) {
      const twitterResult = await processTwitterData(tweets);
      console.log(`🐦 Twitter: ${twitterResult.newCount} new, ${twitterResult.duplicateCount} duplicates`);
    }

    // Scrape Instagram
    const posts = await scrapeInstagram();
    if (posts.length > 0) {
      const instaResult = await processInstagramData(posts);
      console.log(`📸 Instagram: ${instaResult.newCount} new, ${instaResult.duplicateCount} duplicates`);
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Social media scraping cycle complete\n');

  } catch (error) {
    console.error('Error in social media scraping:', error);
  }
}

/**
 * Start periodic social media monitoring
 */
export function startSocialMediaMonitoring() {
  console.log('\n🎯 Initializing social media monitoring service...');

  const token = getApifyToken();
  if (!token || token === 'your_apify_token_here') {
    console.log('⚠️ Apify API token not configured. Social media monitoring disabled.');
    console.log('   Add APIFY_API_TOKEN to .env to enable Twitter/Instagram scraping.\n');
    return;
  }

  console.log('✅ Social media monitoring service started');
  console.log('   - Platforms: Twitter, Instagram');
  console.log('   - Polling interval: every 3 hours');
  console.log('   - Initial scrape in 30 seconds\n');

  // Initial scrape after 30 seconds
  setTimeout(() => {
    runSocialMediaScrape();
  }, 30000);

  // Then every 3 hours (to conserve Apify credits)
  setInterval(() => {
    runSocialMediaScrape();
  }, 3 * 60 * 60 * 1000);
}

export default {
  scrapeTwitter,
  scrapeInstagram,
  runSocialMediaScrape,
  startSocialMediaMonitoring
};
