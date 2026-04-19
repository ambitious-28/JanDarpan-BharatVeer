/**
 * YouTube API Routes
 *
 * Provides endpoints for querying YouTube videos and comments
 */

import express from 'express';
import { pool } from '../api-server.js';
import { getQueryHealth, getQuotaInfo } from '../services/youtube-monitor.js';

const router = express.Router();

// GET /api/youtube/videos - List unique videos with aggregated comment data
router.get('/videos', async (req, res) => {
  try {
    const {
      constituency_id,
      sentiment, // Filter by overall video sentiment
      limit = 20,
      offset = 0,
      sort = 'comment_count', // comment_count, sentiment_score, latest_comment_at
      order = 'DESC',
    } = req.query;

    // Build base query to aggregate comments by video
    let query = `
      SELECT
        sentiment_details->>'video_id' as video_id,
        sentiment_details->>'video_title' as title,
        sentiment_details->>'channel_title' as channel,
        sentiment_details->>'channel_id' as channel_id,
        sentiment_details->>'thumbnail_url' as thumbnail,
        sentiment_details->>'video_url' as video_url,
        COUNT(*) as comment_count,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        AVG(CASE sentiment
          WHEN 'positive' THEN 1
          WHEN 'neutral' THEN 0
          WHEN 'negative' THEN -1
        END) as sentiment_score,
        AVG(sentiment_confidence) as avg_confidence,
        MAX(posted_at) as latest_comment_at,
        MAX(fetched_at) as fetched_at,
        array_agg(DISTINCT constituency_id) FILTER (WHERE constituency_id IS NOT NULL) as constituency_ids,
        array_agg(DISTINCT mentions_politician) FILTER (WHERE mentions_politician IS NOT NULL) as politicians,
        array_agg(DISTINCT mentions_party) FILTER (WHERE mentions_party IS NOT NULL) as parties,
        COUNT(*) FILTER (WHERE sentiment_details->>'emotion' = 'anger') as anger_count,
        COUNT(*) FILTER (WHERE sentiment_details->>'emotion' = 'joy') as joy_count,
        COUNT(*) FILTER (WHERE sentiment_details->>'emotion' = 'fear') as fear_count,
        COUNT(*) FILTER (WHERE sentiment_details->>'emotion' = 'sadness') as sadness_count,
        COUNT(*) FILTER (WHERE sentiment_details->>'emotion' = 'surprise') as surprise_count,
        COUNT(*) FILTER (WHERE sentiment_details->>'emotion' = 'disgust') as disgust_count,
        COUNT(*) FILTER (WHERE sentiment_details->>'emotion' = 'neutral') as neutral_emotion_count
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND sentiment_details->>'video_id' IS NOT NULL
    `;

    const params = [];

    if (constituency_id) {
      params.push(constituency_id);
      query += ` AND constituency_id = $${params.length}`;
    }

    query += `
      GROUP BY
        sentiment_details->>'video_id',
        sentiment_details->>'video_title',
        sentiment_details->>'channel_title',
        sentiment_details->>'channel_id',
        sentiment_details->>'thumbnail_url',
        sentiment_details->>'video_url'
    `;

    // Apply sentiment filter to aggregated results using HAVING
    if (sentiment) {
      const sentimentCondition = sentiment === 'positive'
        ? 'sentiment_score > 0.2'
        : sentiment === 'negative'
        ? 'sentiment_score < -0.2'
        : 'sentiment_score >= -0.2 AND sentiment_score <= 0.2';

      query += ` HAVING ${sentimentCondition}`;
    }

    // Sorting
    const allowedSortColumns = ['comment_count', 'sentiment_score', 'latest_comment_at', 'avg_confidence'];
    const sortColumn = allowedSortColumns.includes(sort) ? sort : 'comment_count';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    // Pagination
    params.push(limit, offset);
    query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const result = await pool.query(query, params);

    // Get total unique video count
    let countQuery = `
      SELECT COUNT(DISTINCT sentiment_details->>'video_id') as count
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND sentiment_details->>'video_id' IS NOT NULL
    `;

    if (constituency_id) {
      countQuery += ` AND constituency_id = $1`;
    }

    const countResult = await pool.query(
      countQuery,
      constituency_id ? [constituency_id] : []
    );

    // Process results to determine overall sentiment and emotion breakdown
    const videos = result.rows.map(video => {
      const score = parseFloat(video.sentiment_score) || 0;
      let overall_sentiment = 'neutral';

      if (score > 0.2) {
        overall_sentiment = 'positive';
      } else if (score < -0.2) {
        overall_sentiment = 'negative';
      }

      // Calculate emotion breakdown percentages
      const totalComments = parseInt(video.comment_count);
      const angerCount = parseInt(video.anger_count) || 0;
      const joyCount = parseInt(video.joy_count) || 0;
      const fearCount = parseInt(video.fear_count) || 0;
      const sadnessCount = parseInt(video.sadness_count) || 0;
      const surpriseCount = parseInt(video.surprise_count) || 0;
      const disgustCount = parseInt(video.disgust_count) || 0;
      const neutralEmotionCount = parseInt(video.neutral_emotion_count) || 0;

      const emotionBreakdown = {
        anger: totalComments > 0 ? Math.round((angerCount / totalComments) * 100) : 0,
        joy: totalComments > 0 ? Math.round((joyCount / totalComments) * 100) : 0,
        fear: totalComments > 0 ? Math.round((fearCount / totalComments) * 100) : 0,
        sadness: totalComments > 0 ? Math.round((sadnessCount / totalComments) * 100) : 0,
        surprise: totalComments > 0 ? Math.round((surpriseCount / totalComments) * 100) : 0,
        disgust: totalComments > 0 ? Math.round((disgustCount / totalComments) * 100) : 0,
        neutral: totalComments > 0 ? Math.round((neutralEmotionCount / totalComments) * 100) : 0
      };

      // Find dominant emotion
      const dominantEmotion = Object.entries(emotionBreakdown)
        .reduce((a, b) => a[1] > b[1] ? a : b)[0];

      return {
        ...video,
        overall_sentiment,
        comment_count: totalComments,
        positive_count: parseInt(video.positive_count),
        neutral_count: parseInt(video.neutral_count),
        negative_count: parseInt(video.negative_count),
        sentiment_score: parseFloat(video.sentiment_score).toFixed(3),
        avg_confidence: parseFloat(video.avg_confidence).toFixed(2),
        emotion_breakdown: emotionBreakdown,
        dominant_emotion: dominantEmotion
      };
    });

    res.json({
      success: true,
      videos,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + videos.length < parseInt(countResult.rows[0].count),
      },
    });
  } catch (error) {
    console.error('Error fetching YouTube videos:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch YouTube videos',
      message: error.message,
    });
  }
});

// GET /api/youtube/comments - List all YouTube comments with filters
router.get('/comments', async (req, res) => {
  try {
    const {
      video_id, // Filter by specific video
      constituency_id,
      sentiment,
      limit = 50,
      offset = 0,
      sort = 'posted_at',
      order = 'DESC',
    } = req.query;

    let query = `
      SELECT
        sm.*,
        c.name as constituency_name,
        c.district
      FROM social_media_mentions sm
      LEFT JOIN constituencies c ON sm.constituency_id = c.id
      WHERE sm.platform = 'youtube'
    `;

    const params = [];

    if (video_id) {
      params.push(video_id);
      query += ` AND sm.sentiment_details->>'video_id' = $${params.length}`;
    }

    if (constituency_id) {
      params.push(constituency_id);
      query += ` AND sm.constituency_id = $${params.length}`;
    }

    if (sentiment) {
      params.push(sentiment);
      query += ` AND sm.sentiment = $${params.length}`;
    }

    // Sorting
    const allowedSortColumns = ['posted_at', 'fetched_at', 'likes_count', 'comments_count', 'sentiment_confidence'];
    const sortColumn = allowedSortColumns.includes(sort) ? sort : 'posted_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY sm.${sortColumn} ${sortOrder}`;

    // Pagination
    params.push(limit, offset);
    query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM social_media_mentions WHERE platform = \'youtube\'';
    const countParams = [];

    if (video_id) {
      countParams.push(video_id);
      countQuery += ` AND sentiment_details->>'video_id' = $${countParams.length}`;
    }

    if (constituency_id) {
      countParams.push(constituency_id);
      countQuery += ` AND constituency_id = $${countParams.length}`;
    }

    if (sentiment) {
      countParams.push(sentiment);
      countQuery += ` AND sentiment = $${countParams.length}`;
    }

    const countResult = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      comments: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + result.rows.length < parseInt(countResult.rows[0].count),
      },
    });
  } catch (error) {
    console.error('Error fetching YouTube comments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch YouTube comments',
      message: error.message,
    });
  }
});

// GET /api/youtube/summary - Aggregate statistics
router.get('/summary', async (req, res) => {
  try {
    const { hours = 24, constituency_id } = req.query;

    let query = `
      SELECT
        COUNT(DISTINCT sentiment_details->>'video_id') as total_videos,
        COUNT(*) as total_comments,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        AVG(sentiment_confidence) as avg_confidence,
        COUNT(DISTINCT constituency_id) FILTER (WHERE constituency_id IS NOT NULL) as constituency_count,
        COUNT(DISTINCT sentiment_details->>'channel_id') as unique_channels,
        SUM(likes_count) as total_likes,
        SUM(comments_count) as total_replies
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND posted_at > NOW() - INTERVAL '${parseInt(hours)} hours'
    `;

    const params = [];
    if (constituency_id) {
      params.push(constituency_id);
      query += ` AND constituency_id = $1`;
    }

    const result = await pool.query(query, params);
    const stats = result.rows[0];

    // Calculate percentages
    const total = parseInt(stats.total_comments);

    // Get quota information
    const quotaInfo = getQuotaInfo();

    res.json({
      success: true,
      timeframe: `${hours} hours`,
      summary: {
        total_videos: parseInt(stats.total_videos),
        total_comments: total,
        unique_channels: parseInt(stats.unique_channels),
        constituency_count: parseInt(stats.constituency_count),
        positive_pct: total > 0 ? ((stats.positive_count / total) * 100).toFixed(2) : 0,
        neutral_pct: total > 0 ? ((stats.neutral_count / total) * 100).toFixed(2) : 0,
        negative_pct: total > 0 ? ((stats.negative_count / total) * 100).toFixed(2) : 0,
        avg_confidence: parseFloat(stats.avg_confidence || 0).toFixed(2),
        total_likes: parseInt(stats.total_likes || 0),
        total_replies: parseInt(stats.total_replies || 0),
      },
      quota: quotaInfo,
    });
  } catch (error) {
    console.error('Error fetching YouTube summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch YouTube summary',
      message: error.message,
    });
  }
});

// GET /api/youtube/query-health - Monitor YouTube query health
router.get('/query-health', async (req, res) => {
  try {
    const health = getQueryHealth();

    res.json({
      success: true,
      queries: health,
      overall_status: health.every(q => q.status === 'healthy') ? 'healthy' : 'degraded',
    });
  } catch (error) {
    console.error('Error fetching query health:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch query health',
      message: error.message,
    });
  }
});

// GET /api/youtube/quota - Get API quota usage information
router.get('/quota', async (req, res) => {
  try {
    const quotaInfo = getQuotaInfo();

    res.json({
      success: true,
      quota: quotaInfo,
    });
  } catch (error) {
    console.error('Error fetching quota info:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch quota information',
      message: error.message,
    });
  }
});

// GET /api/youtube/videos/:videoId - Get single video with all comments
router.get('/videos/:videoId', async (req, res) => {
  try {
    const { videoId } = req.params;

    // Get video metadata from first comment
    const videoResult = await pool.query(`
      SELECT
        sentiment_details->>'video_id' as video_id,
        sentiment_details->>'video_title' as title,
        sentiment_details->>'channel_title' as channel,
        sentiment_details->>'channel_id' as channel_id,
        sentiment_details->>'thumbnail_url' as thumbnail,
        sentiment_details->>'video_url' as video_url,
        COUNT(*) as comment_count,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        AVG(sentiment_confidence) as avg_confidence,
        MAX(posted_at) as latest_comment_at,
        array_agg(DISTINCT mentions_politician) FILTER (WHERE mentions_politician IS NOT NULL) as politicians,
        array_agg(DISTINCT mentions_party) FILTER (WHERE mentions_party IS NOT NULL) as parties
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND sentiment_details->>'video_id' = $1
      GROUP BY
        sentiment_details->>'video_id',
        sentiment_details->>'video_title',
        sentiment_details->>'channel_title',
        sentiment_details->>'channel_id',
        sentiment_details->>'thumbnail_url',
        sentiment_details->>'video_url'
    `, [videoId]);

    if (videoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Video not found',
        message: `No video found with ID ${videoId}`,
      });
    }

    const video = videoResult.rows[0];

    // Calculate overall sentiment
    const score = (video.positive_count - video.negative_count) / video.comment_count;
    let overall_sentiment = 'neutral';
    if (score > 0.2) overall_sentiment = 'positive';
    else if (score < -0.2) overall_sentiment = 'negative';

    // Get all comments for this video
    const commentsResult = await pool.query(`
      SELECT
        sm.*,
        c.name as constituency_name
      FROM social_media_mentions sm
      LEFT JOIN constituencies c ON sm.constituency_id = c.id
      WHERE sm.platform = 'youtube'
        AND sm.sentiment_details->>'video_id' = $1
      ORDER BY sm.posted_at DESC
    `, [videoId]);

    res.json({
      success: true,
      video: {
        ...video,
        overall_sentiment,
        comment_count: parseInt(video.comment_count),
        positive_count: parseInt(video.positive_count),
        neutral_count: parseInt(video.neutral_count),
        negative_count: parseInt(video.negative_count),
        avg_confidence: parseFloat(video.avg_confidence).toFixed(2),
      },
      comments: commentsResult.rows,
    });
  } catch (error) {
    console.error('Error fetching video:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch video',
      message: error.message,
    });
  }
});

export default router;
