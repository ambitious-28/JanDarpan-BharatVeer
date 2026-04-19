import express from 'express';
import { pool } from '../api-server.js';

const router = express.Router();

// GET /api/events - List all political events
router.get('/', async (req, res) => {
  try {
    const { limit = 20, event_type } = req.query;

    let query = `
      SELECT
        pe.*,
        c.name as constituency_name,
        esi.before_score,
        esi.after_score,
        esi.score_change
      FROM political_events pe
      LEFT JOIN constituencies c ON pe.constituency_id = c.id
      LEFT JOIN event_sentiment_impact esi ON pe.id = esi.event_id
      ${event_type ? 'WHERE pe.event_type = $2' : ''}
      ORDER BY pe.event_date DESC
      LIMIT $1
    `;

    const params = event_type ? [limit, event_type] : [limit];
    const result = await pool.query(query, params);

    res.json({
      success: true,
      events: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch events',
      message: error.message
    });
  }
});

// GET /api/events/types - Get event type options
router.get('/types', async (req, res) => {
  res.json({
    success: true,
    types: [
      { value: 'rally', label: 'Rally' },
      { value: 'speech', label: 'Speech' },
      { value: 'policy', label: 'Policy Announcement' },
      { value: 'debate', label: 'Debate' },
      { value: 'protest', label: 'Protest' },
      { value: 'election', label: 'Election Campaign' },
      { value: 'press', label: 'Press Conference' },
      { value: 'other', label: 'Other' }
    ]
  });
});

// POST /api/events - Create a new event
router.post('/', async (req, res) => {
  try {
    const {
      title,
      event_type,
      description,
      event_date,
      constituency_id,
      location,
      venue,
      organized_by,
      key_speakers
    } = req.body;

    if (!title || !event_type || !event_date) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'title, event_type, and event_date are required'
      });
    }

    const result = await pool.query(`
      INSERT INTO political_events (
        title, event_type, description, event_date,
        constituency_id, location, venue, organized_by, key_speakers
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
      title,
      event_type,
      description || null,
      event_date,
      constituency_id || null,
      location || null,
      venue || null,
      organized_by || null,
      key_speakers || null
    ]);

    res.json({
      success: true,
      event: result.rows[0],
      message: 'Event created successfully'
    });
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create event',
      message: error.message
    });
  }
});

// GET /api/events/:id - Get single event with full details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT
        pe.*,
        c.name as constituency_name,
        esi.*
      FROM political_events pe
      LEFT JOIN constituencies c ON pe.constituency_id = c.id
      LEFT JOIN event_sentiment_impact esi ON pe.id = esi.event_id
      WHERE pe.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Event not found'
      });
    }

    res.json({
      success: true,
      event: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch event',
      message: error.message
    });
  }
});

// GET /api/events/:id/impact - Calculate sentiment impact for an event
router.get('/:id/impact', async (req, res) => {
  try {
    const { id } = req.params;
    const { days_before = 7, days_after = 7 } = req.query;

    // Get the event
    const eventResult = await pool.query(
      'SELECT * FROM political_events WHERE id = $1',
      [id]
    );

    if (eventResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Event not found'
      });
    }

    const event = eventResult.rows[0];
    const eventDate = new Date(event.event_date);

    // Build search terms from event title
    const searchTerms = event.title.toLowerCase().split(/\s+/).filter(t => t.length > 2);
    const searchPatterns = searchTerms.map(term => `%${term}%`);

    if (searchPatterns.length === 0) {
      return res.json({
        success: true,
        event,
        impact: null,
        message: 'No searchable terms in event title'
      });
    }

    // Query for BEFORE period (days before event)
    const beforeQuery = `
      SELECT
        sentiment as sentiment_label,
        sentiment_details->>'emotion' as emotion,
        content as text,
        'news' as source,
        published_at as date
      FROM news_articles
      WHERE published_at >= $1::timestamp - INTERVAL '${days_before} days'
        AND published_at < $1::timestamp
        AND (${searchPatterns.map((_, i) => `(LOWER(title) LIKE $${i + 2} OR LOWER(COALESCE(content, '')) LIKE $${i + 2})`).join(' OR ')})

      UNION ALL

      SELECT
        sentiment as sentiment_label,
        sentiment_details->>'emotion' as emotion,
        content as text,
        'youtube' as source,
        posted_at as date
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND posted_at >= $1::timestamp - INTERVAL '${days_before} days'
        AND posted_at < $1::timestamp
        AND (${searchPatterns.map((_, i) => `LOWER(COALESCE(content, '')) LIKE $${i + 2}`).join(' OR ')})
    `;

    // Query for AFTER period (days after event)
    const afterQuery = `
      SELECT
        sentiment as sentiment_label,
        sentiment_details->>'emotion' as emotion,
        content as text,
        'news' as source,
        published_at as date
      FROM news_articles
      WHERE published_at >= $1::timestamp
        AND published_at < $1::timestamp + INTERVAL '${days_after} days'
        AND (${searchPatterns.map((_, i) => `(LOWER(title) LIKE $${i + 2} OR LOWER(COALESCE(content, '')) LIKE $${i + 2})`).join(' OR ')})

      UNION ALL

      SELECT
        sentiment as sentiment_label,
        sentiment_details->>'emotion' as emotion,
        content as text,
        'youtube' as source,
        posted_at as date
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND posted_at >= $1::timestamp
        AND posted_at < $1::timestamp + INTERVAL '${days_after} days'
        AND (${searchPatterns.map((_, i) => `LOWER(COALESCE(content, '')) LIKE $${i + 2}`).join(' OR ')})
    `;

    const params = [eventDate, ...searchPatterns];

    const [beforeResult, afterResult] = await Promise.all([
      pool.query(beforeQuery, params),
      pool.query(afterQuery, params)
    ]);

    // Calculate sentiment breakdown for before period
    const calculateBreakdown = (rows) => {
      if (rows.length === 0) return { positive: 33, neutral: 34, negative: 33 };
      const counts = { positive: 0, neutral: 0, negative: 0 };
      rows.forEach(r => {
        const s = (r.sentiment_label || 'neutral').toLowerCase();
        if (counts.hasOwnProperty(s)) counts[s]++;
        else counts.neutral++;
      });
      return {
        positive: Math.round((counts.positive / rows.length) * 100),
        neutral: Math.round((counts.neutral / rows.length) * 100),
        negative: Math.round((counts.negative / rows.length) * 100)
      };
    };

    // Calculate emotion breakdown
    const calculateEmotions = (rows) => {
      const emotionCounts = {};
      rows.forEach(r => {
        const emotion = r.emotion || 'neutral';
        emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1;
      });
      return Object.entries(emotionCounts)
        .map(([emotion, count]) => ({
          emotion,
          count,
          percentage: Math.round((count / rows.length) * 100)
        }))
        .sort((a, b) => b.percentage - a.percentage);
    };

    // Get sample reactions
    const getSampleReactions = (rows, limit = 5) => {
      return rows.slice(0, limit).map(r => ({
        sentiment: (r.sentiment_label || 'neutral').toLowerCase(),
        text: r.text?.substring(0, 200) + (r.text?.length > 200 ? '...' : ''),
        source: r.source,
        date: r.date
      }));
    };

    const beforeBreakdown = calculateBreakdown(beforeResult.rows);
    const afterBreakdown = calculateBreakdown(afterResult.rows);

    // Calculate sentiment score (0-900)
    const calculateScore = (breakdown) => {
      return Math.max(0, Math.min(900,
        450 + (breakdown.positive * 4.5) - (breakdown.negative * 4.5)
      ));
    };

    const beforeScore = calculateScore(beforeBreakdown);
    const afterScore = calculateScore(afterBreakdown);

    // Get dominant emotion
    const allRows = [...beforeResult.rows, ...afterResult.rows];
    const emotions = calculateEmotions(allRows);
    const dominantEmotion = emotions.length > 0 ? emotions[0].emotion : 'neutral';

    // Generate AI insight
    const scoreChange = afterScore - beforeScore;
    let trendDescription;
    if (scoreChange > 50) {
      trendDescription = 'significant positive shift in public sentiment';
    } else if (scoreChange < -50) {
      trendDescription = 'notable negative shift in public sentiment';
    } else if (afterBreakdown.positive > beforeBreakdown.positive) {
      trendDescription = 'slight improvement in public perception';
    } else if (afterBreakdown.negative > beforeBreakdown.negative) {
      trendDescription = 'slight decline in public sentiment';
    } else {
      trendDescription = 'relatively stable public sentiment';
    }

    const aiInsight = `Analysis of "${event.title}" shows ${trendDescription}. Before the event, sentiment was ${beforeBreakdown.positive}% positive and ${beforeBreakdown.negative}% negative. After the event, sentiment shifted to ${afterBreakdown.positive}% positive and ${afterBreakdown.negative}% negative. The dominant emotion across ${allRows.length} mentions is ${dominantEmotion}.`;

    // Calculate score label
    let scoreLabel;
    if (afterScore >= 750) scoreLabel = 'Excellent Public Response';
    else if (afterScore >= 650) scoreLabel = 'Positive Public Response';
    else if (afterScore >= 550) scoreLabel = 'Average Public Response';
    else if (afterScore >= 400) scoreLabel = 'Mixed Public Reaction';
    else scoreLabel = 'Negative Public Sentiment';

    const impact = {
      before_score: Math.round(beforeScore),
      after_score: Math.round(afterScore),
      score_change: Math.round(scoreChange),
      score_label: scoreLabel,
      before: beforeBreakdown,
      after: afterBreakdown,
      before_count: beforeResult.rows.length,
      after_count: afterResult.rows.length,
      total_mentions: allRows.length,
      emotions,
      dominant_emotion: dominantEmotion,
      public_reactions: getSampleReactions(afterResult.rows),
      ai_insight: {
        text: aiInsight,
        expected_recovery: Math.abs(scoreChange) > 50 ? Math.round(Math.abs(scoreChange) * 0.3) : 5,
        confidence: Math.min(95, 50 + Math.log10(allRows.length + 1) * 25)
      },
      source_breakdown: {
        news: allRows.filter(r => r.source === 'news').length,
        youtube: allRows.filter(r => r.source === 'youtube').length
      },
      days_before,
      days_after
    };

    // Store/update impact in database
    await pool.query(`
      INSERT INTO event_sentiment_impact (
        event_id, before_score, after_score, score_change,
        before_positive_pct, before_neutral_pct, before_negative_pct,
        after_positive_pct, after_neutral_pct, after_negative_pct,
        public_reactions, ai_recommendations, analyzed_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
      ON CONFLICT (event_id) DO UPDATE SET
        before_score = EXCLUDED.before_score,
        after_score = EXCLUDED.after_score,
        score_change = EXCLUDED.score_change,
        before_positive_pct = EXCLUDED.before_positive_pct,
        before_neutral_pct = EXCLUDED.before_neutral_pct,
        before_negative_pct = EXCLUDED.before_negative_pct,
        after_positive_pct = EXCLUDED.after_positive_pct,
        after_neutral_pct = EXCLUDED.after_neutral_pct,
        after_negative_pct = EXCLUDED.after_negative_pct,
        public_reactions = EXCLUDED.public_reactions,
        ai_recommendations = EXCLUDED.ai_recommendations,
        analyzed_at = NOW()
    `, [
      id,
      impact.before_score,
      impact.after_score,
      impact.score_change,
      beforeBreakdown.positive,
      beforeBreakdown.neutral,
      beforeBreakdown.negative,
      afterBreakdown.positive,
      afterBreakdown.neutral,
      afterBreakdown.negative,
      JSON.stringify(impact.public_reactions),
      JSON.stringify({ insight: impact.ai_insight })
    ]);

    res.json({
      success: true,
      event,
      impact
    });
  } catch (error) {
    console.error('Error calculating event impact:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate event impact',
      message: error.message
    });
  }
});

// DELETE /api/events/:id - Delete an event
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM political_events WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Event not found'
      });
    }

    res.json({
      success: true,
      message: 'Event deleted successfully',
      event: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete event',
      message: error.message
    });
  }
});

export default router;
