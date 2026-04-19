/**
 * YouTube Comment Processor Service
 *
 * Handles processing, filtering, and storage of YouTube comments
 * Reuses helper functions from article-processor for consistency
 */

import { pool } from '../api-server.js';
import { analyzeSentiment } from './sentiment-analyzer.js';
import { YOUTUBE_KEYWORDS } from '../config/youtube-channels.config.js';

/**
 * Check if comment/video is Delhi/politics related
 *
 * @param {string} text - Text to check
 * @returns {boolean} - True if Delhi/politics related
 */
function isDelhiRelated(text) {
  const lowerText = (text || '').toLowerCase();
  return YOUTUBE_KEYWORDS.delhiRelated.some(keyword => lowerText.includes(keyword));
}

/**
 * Extract constituency mentions from text
 *
 * @param {string} text - Text to analyze
 * @returns {Promise<number|null>} - Constituency ID or null
 */
async function extractConstituency(text) {
  const lowerText = (text || '').toLowerCase();

  try {
    // Try to match constituency names in the text
    const result = await pool.query(`
      SELECT id, name
      FROM constituencies
      WHERE POSITION(LOWER(name) IN $1) > 0
      LIMIT 1
    `, [lowerText]);

    return result.rows.length > 0 ? result.rows[0].id : null;
  } catch (error) {
    console.error('Error extracting constituency:', error.message);
    return null;
  }
}

/**
 * Extract keywords from text (simple tokenization)
 *
 * @param {string} text - Text to analyze
 * @returns {string[]} - Array of keywords
 */
function extractKeywords(text) {
  if (!text) return [];

  // Simple keyword extraction: split by space, filter common words, lowercase
  const commonWords = new Set(['the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'with', 'to', 'for', 'of', 'as', 'by', 'from']);
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter(word => word.length > 3 && !commonWords.has(word))
    .slice(0, 10); // Take top 10 keywords

  return [...new Set(words)]; // Remove duplicates
}

/**
 * Extract hashtags from text
 *
 * @param {string} text - Text to analyze
 * @returns {string[]} - Array of hashtags
 */
function extractHashtags(text) {
  if (!text) return [];

  const hashtagRegex = /#(\w+)/g;
  const matches = text.match(hashtagRegex);
  return matches ? matches.map(tag => tag.toLowerCase()) : [];
}

/**
 * Process and store a single YouTube comment
 *
 * @param {Object} comment - YouTube comment thread object
 * @param {Object} video - Video information object
 * @param {Object} queryConfig - Query configuration
 * @returns {Promise<Object>} - { status, id?, reason? }
 */
export async function processYouTubeComment(comment, video, queryConfig) {
  try {
    // Extract comment snippet from YouTube API response
    const commentSnippet = comment.snippet.topLevelComment.snippet;

    // Build comment data object
    const commentData = {
      platform: 'youtube',
      post_id: comment.id, // YouTube comment thread ID (unique)
      post_url: `https://youtube.com/watch?v=${video.videoId}&lc=${comment.id}`,
      content: commentSnippet.textDisplay,
      author_handle: commentSnippet.authorChannelId?.value || 'unknown',
      author_name: commentSnippet.authorDisplayName,
      author_followers: null, // Not available from comments API
      likes_count: commentSnippet.likeCount || 0,
      shares_count: 0, // Not applicable for YouTube comments
      comments_count: comment.snippet.totalReplyCount || 0,
      views_count: 0, // Not applicable for comments
      posted_at: new Date(commentSnippet.publishedAt),
      video_id: video.videoId,
      video_title: video.title,
      channel_title: video.channelTitle,
      query_id: queryConfig.id,
    };

    // Filter 1: Delhi-related content (check comment text + video title)
    const fullText = `${commentData.content} ${commentData.video_title}`;

    if (!isDelhiRelated(fullText)) {
      return { status: 'filtered', reason: 'not_delhi_related' };
    }

    // Deduplication: Check if comment ID already exists
    const existingCheck = await pool.query(
      'SELECT id FROM social_media_mentions WHERE post_id = $1',
      [commentData.post_id]
    );

    if (existingCheck.rows.length > 0) {
      // Comment already exists - update engagement metrics
      await pool.query(`
        UPDATE social_media_mentions
        SET likes_count = $1, comments_count = $2
        WHERE post_id = $3
      `, [commentData.likes_count, commentData.comments_count, commentData.post_id]);

      return {
        status: 'duplicate',
        reason: 'post_id_exists',
        id: existingCheck.rows[0].id
      };
    }

    // Enrichment: Sentiment analysis
    const sentiment = await analyzeSentiment(fullText);

    // Enrichment: Constituency extraction
    const constituencyId = await extractConstituency(fullText);

    // Extract keywords and hashtags
    const keywords = extractKeywords(commentData.content);
    const hashtags = extractHashtags(commentData.content);

    // Extract mentions of politicians and parties from sentiment details
    const mentionsPolitician = sentiment.details?.entities?.politicians?.[0] || null;
    const mentionsParty = sentiment.details?.entities?.parties?.[0] || null;

    // Database insertion
    const result = await pool.query(`
      INSERT INTO social_media_mentions (
        platform, post_id, post_url, content,
        author_handle, author_name, author_followers,
        likes_count, shares_count, comments_count, views_count,
        sentiment, sentiment_confidence, sentiment_details,
        constituency_id, mentions_politician, mentions_party,
        topics, keywords, hashtags,
        posted_at, fetched_at, analyzed_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, NOW(), NOW())
      RETURNING id
    `, [
      commentData.platform,
      commentData.post_id,
      commentData.post_url,
      commentData.content,
      commentData.author_handle,
      commentData.author_name,
      commentData.author_followers,
      commentData.likes_count,
      commentData.shares_count,
      commentData.comments_count,
      commentData.views_count,
      sentiment.label,
      sentiment.confidence,
      JSON.stringify({
        ...sentiment.details,
        video_id: commentData.video_id,
        video_title: commentData.video_title,
        channel_title: commentData.channel_title,
        query_id: commentData.query_id,
      }),
      constituencyId,
      mentionsPolitician,
      mentionsParty,
      sentiment.topics || [],
      keywords,
      hashtags,
      commentData.posted_at,
    ]);

    console.log(`   ✅ Stored: ${commentData.content.substring(0, 60)}... (Sentiment: ${sentiment.label})`);

    return { status: 'inserted', id: result.rows[0].id };
  } catch (error) {
    console.error('Error in processYouTubeComment:', error.message);
    return { status: 'error', error: error.message };
  }
}
