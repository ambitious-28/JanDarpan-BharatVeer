import express from 'express';
import { pool } from '../api-server.js';
import { runSocialMediaScrape } from '../services/apify-scraper.js';

const router = express.Router();

// GET /api/social-media - Get all social media mentions
router.get('/', async (req, res) => {
  try {
    const { platform, limit = 50, sentiment } = req.query;

    let query = `
      SELECT
        id, platform, content, author_handle, author_name,
        posted_at, likes_count, comments_count, shares_count,
        sentiment, sentiment_details, hashtags, post_url
      FROM social_media_mentions
      WHERE 1=1
    `;
    const params = [];

    if (platform && platform !== 'all') {
      params.push(platform);
      query += ` AND platform = $${params.length}`;
    }

    if (sentiment) {
      params.push(sentiment);
      query += ` AND sentiment = $${params.length}`;
    }

    params.push(parseInt(limit));
    query += ` ORDER BY posted_at DESC LIMIT $${params.length}`;

    const result = await pool.query(query, params);

    res.json({
      success: true,
      mentions: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching social media:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch social media data',
      message: error.message
    });
  }
});

// GET /api/social-media/stats - Get social media statistics
router.get('/stats', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        platform,
        COUNT(*) as total_mentions,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        SUM(likes_count) as total_likes,
        SUM(comments_count) as total_comments,
        MAX(posted_at) as latest_post
      FROM social_media_mentions
      GROUP BY platform
      ORDER BY total_mentions DESC
    `);

    res.json({
      success: true,
      stats: result.rows
    });
  } catch (error) {
    console.error('Error fetching social media stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

// GET /api/social-media/twitter - Get Twitter mentions only
router.get('/twitter', async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const result = await pool.query(`
      SELECT *
      FROM social_media_mentions
      WHERE platform = 'twitter'
      ORDER BY posted_at DESC
      LIMIT $1
    `, [parseInt(limit)]);

    res.json({
      success: true,
      tweets: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching Twitter data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch Twitter data',
      message: error.message
    });
  }
});

// GET /api/social-media/instagram - Get Instagram mentions only
router.get('/instagram', async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const result = await pool.query(`
      SELECT *
      FROM social_media_mentions
      WHERE platform = 'instagram'
      ORDER BY posted_at DESC
      LIMIT $1
    `, [parseInt(limit)]);

    res.json({
      success: true,
      posts: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching Instagram data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch Instagram data',
      message: error.message
    });
  }
});

// POST /api/social-media/scrape - Manually trigger a scrape
router.post('/scrape', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Social media scrape started in background'
    });

    // Run scrape in background
    runSocialMediaScrape();
  } catch (error) {
    console.error('Error starting scrape:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start scrape',
      message: error.message
    });
  }
});

export default router;
