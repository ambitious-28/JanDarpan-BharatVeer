/**
 * News Articles API Routes
 *
 * Provides endpoints for querying news articles fetched from RSS feeds
 */

import express from 'express';
import { pool } from '../api-server.js';
import { getFeedHealth } from '../services/rss-monitor.js';

const router = express.Router();

// GET /api/news - List news articles with filters
router.get('/', async (req, res) => {
  try {
    const {
      source, // Feed ID or source name
      constituency_id,
      sentiment, // positive, neutral, negative
      topic,
      keyword, // Free-text keyword search in title/content/excerpt
      limit = 50,
      offset = 0,
      sort = 'published_at', // published_at, fetched_at, sentiment_confidence
      order = 'DESC',
    } = req.query;

    let query = 'SELECT * FROM news_articles WHERE 1=1';
    const params = [];

    if (source) {
      params.push(source);
      query += ` AND (feed_id = $${params.length} OR source_name ILIKE '%' || $${params.length} || '%')`;
    }

    if (constituency_id) {
      params.push(constituency_id);
      query += ` AND constituency_id = $${params.length}`;
    }

    if (sentiment) {
      params.push(sentiment);
      query += ` AND sentiment = $${params.length}`;
    }

    if (topic) {
      params.push(topic);
      query += ` AND $${params.length} = ANY(topics)`;
    }

    if (keyword) {
      params.push(`%${keyword}%`);
      query += ` AND (title ILIKE $${params.length} OR COALESCE(content, '') ILIKE $${params.length} OR COALESCE(excerpt, '') ILIKE $${params.length})`;
    }

    // Sorting
    const allowedSortColumns = ['published_at', 'fetched_at', 'sentiment_confidence', 'created_at'];
    const sortColumn = allowedSortColumns.includes(sort) ? sort : 'published_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    // Pagination
    params.push(limit, offset);
    query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const result = await pool.query(query, params);

    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) FROM news_articles');

    res.json({
      success: true,
      articles: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + result.rows.length < parseInt(countResult.rows[0].count),
      },
    });
  } catch (error) {
    console.error('Error fetching news:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch news articles',
      message: error.message,
    });
  }
});

// GET /api/news/search/query - Full-text search (MUST come before /:id)
router.get('/search/query', async (req, res) => {
  try {
    const { q, limit = 20, offset = 0 } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing search query',
        message: 'Please provide a search query parameter "q"',
      });
    }

    const result = await pool.query(`
      SELECT
        *,
        ts_rank(
          to_tsvector('english', title || ' ' || COALESCE(content, '') || ' ' || COALESCE(excerpt, '')),
          plainto_tsquery('english', $1)
        ) AS rank
      FROM news_articles
      WHERE to_tsvector('english', title || ' ' || COALESCE(content, '') || ' ' || COALESCE(excerpt, ''))
        @@ plainto_tsquery('english', $1)
      ORDER BY rank DESC, published_at DESC
      LIMIT $2 OFFSET $3
    `, [q, limit, offset]);

    res.json({
      success: true,
      articles: result.rows,
      query: q,
      count: result.rows.length,
    });
  } catch (error) {
    console.error('Error searching news:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message,
    });
  }
});

// GET /api/news/sentiment-summary - Aggregate sentiment statistics
router.get('/sentiment-summary', async (req, res) => {
  try {
    const { hours = 24, constituency_id } = req.query;

    let query = `
      SELECT
        COUNT(*) as total_articles,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        AVG(sentiment_confidence) as avg_confidence,
        COUNT(DISTINCT source_name) as source_count,
        COUNT(DISTINCT constituency_id) FILTER (WHERE constituency_id IS NOT NULL) as constituency_count
      FROM news_articles
      WHERE published_at > NOW() - INTERVAL '${parseInt(hours)} hours'
    `;

    const params = [];
    if (constituency_id) {
      params.push(constituency_id);
      query += ` AND constituency_id = $1`;
    }

    const result = await pool.query(query, params);
    const stats = result.rows[0];

    // Calculate percentages
    const total = parseInt(stats.total_articles);

    res.json({
      success: true,
      timeframe: `${hours} hours`,
      summary: {
        total_articles: total,
        positive_pct: total > 0 ? ((stats.positive_count / total) * 100).toFixed(2) : 0,
        neutral_pct: total > 0 ? ((stats.neutral_count / total) * 100).toFixed(2) : 0,
        negative_pct: total > 0 ? ((stats.negative_count / total) * 100).toFixed(2) : 0,
        avg_confidence: parseFloat(stats.avg_confidence || 0).toFixed(2),
        source_count: parseInt(stats.source_count),
        constituency_count: parseInt(stats.constituency_count),
      },
    });
  } catch (error) {
    console.error('Error fetching sentiment summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sentiment summary',
      message: error.message,
    });
  }
});

// GET /api/news/feed-health - Monitor RSS feed health
router.get('/feed-health', async (req, res) => {
  try {
    const health = getFeedHealth();

    res.json({
      success: true,
      feeds: health,
      overall_status: health.every(f => f.status === 'healthy') ? 'healthy' : 'degraded',
    });
  } catch (error) {
    console.error('Error fetching feed health:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch feed health',
      message: error.message,
    });
  }
});

// GET /api/news/sources - List all configured RSS feeds with statistics
router.get('/sources/stats', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        feed_id,
        source_name,
        COUNT(*) as article_count,
        MAX(published_at) as latest_article_date,
        MIN(published_at) as oldest_article_date,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count
      FROM news_articles
      WHERE feed_id IS NOT NULL
      GROUP BY feed_id, source_name
      ORDER BY article_count DESC
    `);

    res.json({
      success: true,
      sources: result.rows,
    });
  } catch (error) {
    console.error('Error fetching sources:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sources',
      message: error.message,
    });
  }
});

// GET /api/news/:id - Get single article (MUST be last to avoid matching other routes)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT
        na.*,
        c.name as constituency_name,
        c.district
      FROM news_articles na
      LEFT JOIN constituencies c ON na.constituency_id = c.id
      WHERE na.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Article not found',
        message: `No article found with ID ${id}`,
      });
    }

    res.json({
      success: true,
      article: result.rows[0],
    });
  } catch (error) {
    console.error('Error fetching article:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch article',
      message: error.message,
    });
  }
});

export default router;
