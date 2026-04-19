/**
 * Article Processor Service
 *
 * Handles deduplication, enrichment, and database insertion for news articles
 */

import crypto from 'crypto';
import { pool } from '../api-server.js';
import { analyzeSentiment } from './sentiment-analyzer.js';
import { KEYWORDS } from '../config/rss-feeds.config.js';

/**
 * Generate content hash for deduplication
 *
 * @param {string} title - Article title
 * @param {string} excerpt - Article excerpt
 * @param {string} author - Article author
 * @returns {string} - SHA256 hash
 */
function generateContentHash(title, excerpt, author) {
  const hashInput = `${title}|${excerpt || ''}|${author || ''}`;
  return crypto
    .createHash('sha256')
    .update(hashInput)
    .digest('hex');
}

/**
 * Check if article is Delhi/politics related
 *
 * @param {string} text - Text to check
 * @returns {boolean} - True if Delhi/politics related
 */
function isDelhiRelated(text) {
  const lowerText = (text || '').toLowerCase();
  return KEYWORDS.delhiRelated.some(keyword => lowerText.includes(keyword));
}

/**
 * Extract constituency mentions from text
 * Simple keyword matching against constituency names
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
 * Process and store a single RSS item
 *
 * @param {Object} item - RSS feed item
 * @param {Object} feedConfig - Feed configuration
 * @returns {Promise<Object>} - { status, id?, reason? }
 */
export async function processArticle(item, feedConfig) {
  try {
    // Extract basic data from RSS item
    const articleData = {
      article_url: item.link,
      title: item.title,
      content: item.content || item['content:encoded'] || item.contentSnippet,
      excerpt: item.contentSnippet || item.summary,
      source_name: feedConfig.name,
      source_type: 'RSS',
      author: item.creator || item.author || null,
      published_at: item.pubDate ? new Date(item.pubDate) : new Date(),
      guid: item.guid || item.id || null,
      feed_id: feedConfig.id,
    };

    // Filter: Only Delhi/politics related articles
    const fullText = `${articleData.title} ${articleData.content || ''} ${articleData.excerpt || ''}`;

    if (!isDelhiRelated(fullText)) {
      return { status: 'filtered', reason: 'not_delhi_related' };
    }

    // Generate content hash for deduplication
    const contentHash = generateContentHash(
      articleData.title,
      articleData.excerpt,
      articleData.author
    );

    // === 3-Layer Deduplication ===

    // Layer 1: URL check (exact match)
    const urlCheck = await pool.query(
      'SELECT id FROM news_articles WHERE article_url = $1',
      [articleData.article_url]
    );

    if (urlCheck.rows.length > 0) {
      // Update fetch_count and last_fetched_at
      await pool.query(
        'UPDATE news_articles SET fetch_count = fetch_count + 1, last_fetched_at = NOW() WHERE id = $1',
        [urlCheck.rows[0].id]
      );
      return { status: 'duplicate', reason: 'url_match', id: urlCheck.rows[0].id };
    }

    // Layer 2: GUID check
    if (articleData.guid) {
      const guidCheck = await pool.query(
        'SELECT id FROM news_articles WHERE guid = $1',
        [articleData.guid]
      );

      if (guidCheck.rows.length > 0) {
        return { status: 'duplicate', reason: 'guid_match', id: guidCheck.rows[0].id };
      }
    }

    // Layer 3: Content hash check (within last 24 hours)
    const hashCheck = await pool.query(
      `SELECT id FROM news_articles
       WHERE content_hash = $1
       AND published_at > NOW() - INTERVAL '24 hours'`,
      [contentHash]
    );

    if (hashCheck.rows.length > 0) {
      return { status: 'duplicate', reason: 'content_hash_match', id: hashCheck.rows[0].id };
    }

    // === Enrichment ===

    // Analyze sentiment
    const sentiment = await analyzeSentiment(fullText);

    // Extract constituency mention
    const constituencyId = await extractConstituency(fullText);

    // === Database Insertion ===

    const result = await pool.query(`
      INSERT INTO news_articles (
        article_url, title, content, excerpt,
        source_name, source_type, author,
        published_at, fetched_at,
        guid, content_hash, feed_id,
        sentiment, sentiment_confidence, sentiment_details,
        topics, keywords, constituency_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING id
    `, [
      articleData.article_url,
      articleData.title,
      articleData.content,
      articleData.excerpt,
      articleData.source_name,
      articleData.source_type,
      articleData.author,
      articleData.published_at,
      articleData.guid,
      contentHash,
      articleData.feed_id,
      sentiment.label,
      sentiment.confidence,
      JSON.stringify(sentiment.details),
      sentiment.topics,
      item.categories || [],
      constituencyId,
    ]);

    const articleId = result.rows[0].id;

    console.log(`   ✅ Stored: ${articleData.title.substring(0, 60)}... (ID: ${articleId}, Sentiment: ${sentiment.label})`);

    return { status: 'inserted', id: articleId };

  } catch (error) {
    console.error('Error in processArticle:', error.message);
    return { status: 'error', error: error.message };
  }
}

export default {
  processArticle,
  generateContentHash,
  isDelhiRelated,
  extractConstituency,
};
