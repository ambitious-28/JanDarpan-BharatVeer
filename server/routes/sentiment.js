import express from 'express';
import { pool } from '../api-server.js';
import { generateAIInsight } from '../services/gemini-insights.js';
import { generateForecastReport } from '../services/forecast-engine.js';

const router = express.Router();

// GET /api/sentiment/constituency/:id/issues - Aggregate top issues from scraped data
// Must be registered BEFORE the generic /constituency/:id route
router.get('/constituency/:id/issues', async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '30' } = req.query; // days

    const result = await pool.query(`
      WITH combined_topics AS (
        SELECT UNNEST(topics) as topic, sentiment
        FROM news_articles
        WHERE constituency_id = $1
          AND published_at > NOW() - make_interval(days => $2::int)
          AND topics IS NOT NULL AND array_length(topics, 1) > 0
        UNION ALL
        SELECT UNNEST(topics) as topic, sentiment
        FROM social_media_mentions
        WHERE constituency_id = $1
          AND posted_at > NOW() - make_interval(days => $2::int)
          AND topics IS NOT NULL AND array_length(topics, 1) > 0
      ),
      topic_stats AS (
        SELECT
          topic,
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
          COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count
        FROM combined_topics
        GROUP BY topic
        HAVING COUNT(*) >= 2
      )
      SELECT topic, total, negative_count, positive_count,
        ROUND((negative_count::numeric / NULLIF(total, 0)) * 100) as negative_pct,
        ROUND((positive_count::numeric / NULLIF(total, 0)) * 100) as positive_pct
      FROM topic_stats
      ORDER BY total DESC
    `, [id, parseInt(period)]);

    const rows = result.rows;

    const negative = rows
      .filter(r => r.negative_pct > 0)
      .sort((a, b) => b.negative_pct - a.negative_pct)
      .slice(0, 4)
      .map(r => ({ issue: r.topic, percentage: parseInt(r.negative_pct) }));

    const positive = rows
      .filter(r => r.positive_pct > 0)
      .sort((a, b) => b.positive_pct - a.positive_pct)
      .slice(0, 4)
      .map(r => ({ issue: r.topic, percentage: parseInt(r.positive_pct) }));

    res.json({ success: true, negative, positive });
  } catch (error) {
    console.error('Error fetching constituency issues:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch issue data',
      message: error.message
    });
  }
});

// GET /api/sentiment/constituency/:id/trending - Recent posts/articles for a constituency
router.get('/constituency/:id/trending', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = '8' } = req.query;

    const result = await pool.query(`
      (
        SELECT
          'News' as platform,
          title as content,
          sentiment,
          published_at as posted_at,
          0 as engagement_score,
          source_name as author
        FROM news_articles
        WHERE constituency_id = $1
          AND published_at > NOW() - INTERVAL '7 days'
        ORDER BY published_at DESC
        LIMIT $2
      )
      UNION ALL
      (
        SELECT
          platform,
          content,
          sentiment,
          posted_at,
          engagement_score,
          author_handle as author
        FROM social_media_mentions
        WHERE constituency_id = $1
          AND posted_at > NOW() - INTERVAL '7 days'
        ORDER BY posted_at DESC
        LIMIT $2
      )
      ORDER BY posted_at DESC
      LIMIT $2
    `, [id, parseInt(limit)]);

    const platformMap = {
      'youtube': 'YouTube',
      'twitter': 'Twitter/X',
      'instagram': 'Instagram',
      'facebook': 'Facebook',
      'whatsapp': 'WhatsApp',
      'News': 'News',
    };

    const toneMap = {
      'positive': 'Positive',
      'negative': 'Negative',
      'neutral': 'Neutral',
    };

    const formatRelativeTime = (date) => {
      const now = new Date();
      const diff = now - new Date(date);
      const mins = Math.floor(diff / 60000);
      if (mins < 60) return `${mins} mins ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs} hrs ago`;
      const days = Math.floor(hrs / 24);
      return `${days}d ago`;
    };

    const formatEngagement = (score) => {
      if (!score || score === 0) return 'News article';
      if (score >= 1000) return `${(score / 1000).toFixed(1)}k engagement`;
      return `${score} engagement`;
    };

    const posts = result.rows.map(row => ({
      source: platformMap[row.platform] || 'Twitter/X',
      text: row.content,
      tone: toneMap[row.sentiment] || 'Neutral',
      engagement: formatEngagement(row.engagement_score),
      timestamp: formatRelativeTime(row.posted_at),
    }));

    res.json({ success: true, posts });
  } catch (error) {
    console.error('Error fetching trending posts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending posts',
      message: error.message
    });
  }
});

// GET /api/sentiment/constituency/:id/opposition - Opposition actor mentions
router.get('/constituency/:id/opposition', async (req, res) => {
  try {
    const { id } = req.params;

    const constituencyResult = await pool.query(
      'SELECT party FROM constituencies WHERE id = $1',
      [id]
    );
    const rulingParty = constituencyResult.rows[0]?.party || 'BJP';

    const result = await pool.query(`
      SELECT
        mentions_politician as name,
        mentions_party as party,
        COUNT(*) as mention_count,
        SUM(engagement_score) as total_engagement,
        MAX(posted_at) as last_active
      FROM social_media_mentions
      WHERE constituency_id = $1
        AND mentions_politician IS NOT NULL
        AND mentions_politician != ''
        AND mentions_party IS NOT NULL
        AND mentions_party != $2
        AND posted_at > NOW() - INTERVAL '30 days'
      GROUP BY mentions_politician, mentions_party
      ORDER BY mention_count DESC
      LIMIT 5
    `, [id, rulingParty]);

    const actors = result.rows.map(row => {
      const engagement = parseInt(row.total_engagement) || 0;
      let reach = 'Low reach';
      if (engagement > 5000) reach = 'High reach';
      else if (engagement > 1000) reach = 'Medium reach';

      const mentions = parseInt(row.mention_count);
      let impact = 'Minimal';
      if (mentions >= 10) impact = '-9%';
      else if (mentions >= 5) impact = '-4%';

      return {
        name: row.name,
        party: row.party,
        activity: `${mentions} mentions in news/social media in last 30 days`,
        impact,
        reach,
      };
    });

    res.json({ success: true, actors });
  } catch (error) {
    console.error('Error fetching opposition data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch opposition data',
      message: error.message
    });
  }
});

// GET /api/sentiment/constituency/:id - Get latest sentiment for constituency
router.get('/constituency/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '24h' } = req.query;

    // Get most recent sentiment report
    const result = await pool.query(`
      SELECT
        sr.*,
        c.name as constituency_name,
        c.district
      FROM sentiment_reports sr
      JOIN constituencies c ON sr.constituency_id = c.id
      WHERE sr.constituency_id = $1
        AND sr.time_period = $2
        AND sr.booth_id IS NULL
      ORDER BY sr.recorded_at DESC
      LIMIT 1
    `, [id, period]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No sentiment data found',
        message: `This constituency does not have sentiment analysis data yet. Data will be available once social media monitoring begins.`,
        constituency_id: id
      });
    }

    // Get historical trend (last 7 days)
    const trendResult = await pool.query(`
      SELECT
        DATE(recorded_at) as date,
        AVG(sentiment_score) as avg_score,
        AVG(positive_pct) as avg_positive,
        AVG(negative_pct) as avg_negative,
        AVG(neutral_pct) as avg_neutral
      FROM sentiment_reports
      WHERE constituency_id = $1
        AND recorded_at > NOW() - INTERVAL '7 days'
      GROUP BY DATE(recorded_at)
      ORDER BY date ASC
    `, [id]);

    res.json({
      success: true,
      current: result.rows[0],
      trend: trendResult.rows,
      period: period
    });
  } catch (error) {
    console.error('Error fetching sentiment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sentiment data',
      message: error.message
    });
  }
});

// GET /api/sentiment/booth/:constituencyId/:boothId
router.get('/booth/:constituencyId/:boothId', async (req, res) => {
  try {
    const { constituencyId, boothId } = req.params;

    const result = await pool.query(`
      SELECT
        sr.*,
        b.booth_number,
        b.name as booth_name,
        b.address
      FROM sentiment_reports sr
      JOIN booths b ON sr.booth_id = b.id
      WHERE sr.constituency_id = $1
        AND sr.booth_id = $2
      ORDER BY sr.recorded_at DESC
      LIMIT 1
    `, [constituencyId, boothId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No booth sentiment data',
        message: 'This booth does not have sentiment analysis data yet.'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching booth sentiment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch booth sentiment',
      message: error.message
    });
  }
});

// GET /api/sentiment/overview - Get overall sentiment across all constituencies
router.get('/overview', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(DISTINCT constituency_id) as tracked_constituencies,
        AVG(sentiment_score) as avg_sentiment_score,
        AVG(positive_pct) as avg_positive_pct,
        AVG(negative_pct) as avg_negative_pct,
        AVG(neutral_pct) as avg_neutral_pct,
        SUM(data_points_count) as total_data_points
      FROM sentiment_reports
      WHERE time_period = '24h'
        AND recorded_at > NOW() - INTERVAL '1 day'
        AND booth_id IS NULL
    `);

    res.json({
      success: true,
      overview: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching overview:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sentiment overview',
      message: error.message
    });
  }
});

// GET /api/sentiment/emotions - Get emotion breakdown across all sources
router.get('/emotions', async (req, res) => {
  try {
    const { constituency_id, period = '7d', source } = req.query;

    // Calculate date range
    const periodMap = {
      '24h': '1 day',
      '7d': '7 days',
      '30d': '30 days',
      '90d': '90 days'
    };
    const interval = periodMap[period] || '7 days';

    let params = [];
    let whereClause = '';

    if (constituency_id) {
      params.push(constituency_id);
      whereClause = `AND constituency_id = $${params.length}`;
    }

    // Get emotion data from news articles (default to neutral if no emotion)
    const newsQuery = `
      SELECT
        'news' as source,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COUNT(*) as count,
        AVG(COALESCE((sentiment_details->>'emotion_confidence')::float, 50)) as avg_confidence
      FROM news_articles
      WHERE published_at > NOW() - INTERVAL '${interval}'
        ${whereClause}
      GROUP BY COALESCE(sentiment_details->>'emotion', 'neutral')
    `;

    // Get emotion data from YouTube comments
    const youtubeQuery = `
      SELECT
        'youtube' as source,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COUNT(*) as count,
        AVG(COALESCE((sentiment_details->>'emotion_confidence')::float, 50)) as avg_confidence
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND posted_at > NOW() - INTERVAL '${interval}'
        ${whereClause}
      GROUP BY COALESCE(sentiment_details->>'emotion', 'neutral')
    `;

    // Get emotion data from Twitter
    const twitterQuery = `
      SELECT
        'twitter' as source,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COUNT(*) as count,
        AVG(COALESCE((sentiment_details->>'emotion_confidence')::float, 50)) as avg_confidence
      FROM social_media_mentions
      WHERE platform = 'twitter'
        AND posted_at > NOW() - INTERVAL '${interval}'
        ${whereClause}
      GROUP BY COALESCE(sentiment_details->>'emotion', 'neutral')
    `;

    // Get emotion data from Instagram
    const instagramQuery = `
      SELECT
        'instagram' as source,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COUNT(*) as count,
        AVG(COALESCE((sentiment_details->>'emotion_confidence')::float, 50)) as avg_confidence
      FROM social_media_mentions
      WHERE platform = 'instagram'
        AND posted_at > NOW() - INTERVAL '${interval}'
        ${whereClause}
      GROUP BY COALESCE(sentiment_details->>'emotion', 'neutral')
    `;

    // Execute queries based on source filter
    let results = [];

    if (!source || source === 'all' || source === 'news') {
      const newsResult = await pool.query(newsQuery, params);
      results.push(...newsResult.rows);
    }

    if (!source || source === 'all' || source === 'youtube') {
      const youtubeResult = await pool.query(youtubeQuery, params);
      results.push(...youtubeResult.rows);
    }

    if (!source || source === 'all' || source === 'twitter') {
      const twitterResult = await pool.query(twitterQuery, params);
      results.push(...twitterResult.rows);
    }

    if (!source || source === 'all' || source === 'instagram') {
      const instagramResult = await pool.query(instagramQuery, params);
      results.push(...instagramResult.rows);
    }

    // Aggregate emotions across sources
    const emotionTotals = {};
    let totalMentions = 0;

    results.forEach(row => {
      const emotion = row.emotion || 'neutral';
      if (!emotionTotals[emotion]) {
        emotionTotals[emotion] = { count: 0, confidence_sum: 0 };
      }
      emotionTotals[emotion].count += parseInt(row.count);
      emotionTotals[emotion].confidence_sum += parseFloat(row.avg_confidence || 0) * parseInt(row.count);
      totalMentions += parseInt(row.count);
    });

    // Calculate percentages and format response
    const emotions = Object.entries(emotionTotals).map(([emotion, data]) => ({
      emotion,
      count: data.count,
      percentage: totalMentions > 0 ? Math.round((data.count / totalMentions) * 100) : 0,
      avg_confidence: data.count > 0 ? Math.round((data.confidence_sum / data.count)) : 0
    })).sort((a, b) => b.percentage - a.percentage);

    // Find dominant emotion
    const dominantEmotion = emotions.length > 0 ? emotions[0].emotion : 'neutral';

    // Get source breakdown
    const sourceBreakdown = {
      news: results.filter(r => r.source === 'news').reduce((sum, r) => sum + parseInt(r.count), 0),
      youtube: results.filter(r => r.source === 'youtube').reduce((sum, r) => sum + parseInt(r.count), 0),
      twitter: results.filter(r => r.source === 'twitter').reduce((sum, r) => sum + parseInt(r.count), 0),
      instagram: results.filter(r => r.source === 'instagram').reduce((sum, r) => sum + parseInt(r.count), 0)
    };

    res.json({
      success: true,
      emotions,
      dominant_emotion: dominantEmotion,
      total_mentions: totalMentions,
      source_breakdown: sourceBreakdown,
      period,
      constituency_id: constituency_id || null
    });
  } catch (error) {
    console.error('Error fetching emotions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch emotion data',
      message: error.message
    });
  }
});

// GET /api/sentiment/topic-search - Search for topic-specific emotion analysis
router.get('/topic-search', async (req, res) => {
  try {
    const { q, period = '7d' } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required',
        message: 'Please provide a search query using the "q" parameter'
      });
    }

    const searchTerms = q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    // Calculate date range
    const periodMap = {
      '24h': '1 day',
      '7d': '7 days',
      '30d': '30 days',
      '90d': '90 days'
    };
    const interval = periodMap[period] || '7 days';

    // Build search pattern for each term.
    const searchPatterns = searchTerms.map(term => `%${term}%`);
    const termCount = searchPatterns.length;
    const initialMinRequiredTerms = termCount <= 2 ? termCount : Math.max(2, Math.ceil(termCount * 0.5));

    const newsMatchScoreExpr = searchPatterns
      .map(
        (_, i) =>
          `CASE WHEN (LOWER(title) LIKE $${i + 1} OR LOWER(COALESCE(content, '')) LIKE $${i + 1}) THEN 1 ELSE 0 END`,
      )
      .join(' + ');

    // Query templates. Matching threshold is injected dynamically.
    const buildNewsQuery = (minRequiredTerms) => `
      SELECT
        id,
        title as text,
        sentiment as sentiment_label,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COALESCE((sentiment_details->>'emotion_confidence')::float, 50) as emotion_confidence,
        'news' as source,
        article_url as source_url,
        published_at as date
      FROM news_articles
      WHERE published_at > NOW() - INTERVAL '${interval}'
        AND ((${newsMatchScoreExpr}) >= ${minRequiredTerms})
      ORDER BY published_at DESC
    `;

    const socialMatchScoreExpr = searchPatterns
      .map((_, i) => `CASE WHEN LOWER(COALESCE(content, '')) LIKE $${i + 1} THEN 1 ELSE 0 END`)
      .join(' + ');

    const buildYoutubeQuery = (minRequiredTerms) => `
      SELECT
        id,
        content as text,
        sentiment as sentiment_label,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COALESCE((sentiment_details->>'emotion_confidence')::float, 50) as emotion_confidence,
        'youtube' as source,
        COALESCE(sentiment_details->>'video_url', post_url) as source_url,
        posted_at as date
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND posted_at > NOW() - INTERVAL '${interval}'
        AND ((${socialMatchScoreExpr}) >= ${minRequiredTerms})
      ORDER BY posted_at DESC
    `;

    const buildTwitterQuery = (minRequiredTerms) => `
      SELECT
        id,
        content as text,
        sentiment as sentiment_label,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COALESCE((sentiment_details->>'emotion_confidence')::float, 50) as emotion_confidence,
        'twitter' as source,
        post_url as source_url,
        posted_at as date
      FROM social_media_mentions
      WHERE platform = 'twitter'
        AND posted_at > NOW() - INTERVAL '${interval}'
        AND ((${socialMatchScoreExpr}) >= ${minRequiredTerms})
      ORDER BY posted_at DESC
    `;

    const buildInstagramQuery = (minRequiredTerms) => `
      SELECT
        id,
        content as text,
        sentiment as sentiment_label,
        COALESCE(sentiment_details->>'emotion', 'neutral') as emotion,
        COALESCE((sentiment_details->>'emotion_confidence')::float, 50) as emotion_confidence,
        'instagram' as source,
        post_url as source_url,
        posted_at as date
      FROM social_media_mentions
      WHERE platform = 'instagram'
        AND posted_at > NOW() - INTERVAL '${interval}'
        AND ((${socialMatchScoreExpr}) >= ${minRequiredTerms})
      ORDER BY posted_at DESC
    `;

    const executeSearch = async (minRequiredTerms) => {
      const [newsResult, youtubeResult, twitterResult, instagramResult] = await Promise.all([
        pool.query(buildNewsQuery(minRequiredTerms), searchPatterns),
        pool.query(buildYoutubeQuery(minRequiredTerms), searchPatterns),
        pool.query(buildTwitterQuery(minRequiredTerms), searchPatterns),
        pool.query(buildInstagramQuery(minRequiredTerms), searchPatterns),
      ]);
      return { newsResult, youtubeResult, twitterResult, instagramResult };
    };

    // Adaptive fallback: relax threshold until matches are found.
    let usedMinRequiredTerms = initialMinRequiredTerms;
    let { newsResult, youtubeResult, twitterResult, instagramResult } = await executeSearch(usedMinRequiredTerms);
    let allResults = [...newsResult.rows, ...youtubeResult.rows, ...twitterResult.rows, ...instagramResult.rows];
    while (allResults.length === 0 && usedMinRequiredTerms > 1) {
      usedMinRequiredTerms -= 1;
      ({ newsResult, youtubeResult, twitterResult, instagramResult } = await executeSearch(usedMinRequiredTerms));
      allResults = [...newsResult.rows, ...youtubeResult.rows, ...twitterResult.rows, ...instagramResult.rows];
    }

    // Combine results
    const totalMatches = allResults.length;

    if (totalMatches === 0) {
      return res.json({
        success: true,
        query: q,
        total_matches: 0,
        emotions: [],
        dominant_emotion: null,
        sentiment_breakdown: { positive: 0, neutral: 0, negative: 0 },
        sample_content: [],
        period,
        message: 'No content found matching your search query'
      });
    }

    // Aggregate emotions
    const emotionCounts = {};
    const sentimentCounts = { positive: 0, neutral: 0, negative: 0 };

    allResults.forEach(row => {
      const emotion = row.emotion || 'neutral';
      if (!emotionCounts[emotion]) {
        emotionCounts[emotion] = { count: 0, confidence_sum: 0 };
      }
      emotionCounts[emotion].count += 1;
      emotionCounts[emotion].confidence_sum += row.emotion_confidence || 0;

      // Count sentiment
      const sentiment = (row.sentiment_label || 'neutral').toLowerCase();
      if (sentimentCounts.hasOwnProperty(sentiment)) {
        sentimentCounts[sentiment] += 1;
      } else {
        sentimentCounts.neutral += 1;
      }
    });

    // Calculate percentages
    const emotions = Object.entries(emotionCounts)
      .map(([emotion, data]) => ({
        emotion,
        count: data.count,
        percentage: Math.round((data.count / totalMatches) * 100),
        avg_confidence: data.count > 0 ? Math.round(data.confidence_sum / data.count) : 0
      }))
      .sort((a, b) => b.percentage - a.percentage);

    // Find dominant emotion
    const dominantEmotion = emotions.length > 0 ? emotions[0].emotion : 'neutral';

    // Calculate sentiment breakdown percentages
    const sentimentBreakdown = {
      positive: Math.round((sentimentCounts.positive / totalMatches) * 100),
      neutral: Math.round((sentimentCounts.neutral / totalMatches) * 100),
      negative: Math.round((sentimentCounts.negative / totalMatches) * 100)
    };

    // Get sample content (up to 10 items, diverse emotions)
    const sampleContent = [];
    const seenEmotions = new Set();

    // First, get one sample per emotion
    for (const row of allResults) {
      if (!seenEmotions.has(row.emotion) && sampleContent.length < 10) {
        sampleContent.push({
          text: row.text?.substring(0, 200) + (row.text?.length > 200 ? '...' : ''),
          emotion: row.emotion,
          sentiment: row.sentiment_label,
          source: row.source,
          source_url: row.source_url || null,
          date: row.date
        });
        seenEmotions.add(row.emotion);
      }
    }

    // Fill remaining slots with highest confidence items
    for (const row of allResults) {
      if (sampleContent.length >= 10) break;
      if (!sampleContent.find(s => s.text === row.text?.substring(0, 200) + (row.text?.length > 200 ? '...' : ''))) {
        sampleContent.push({
          text: row.text?.substring(0, 200) + (row.text?.length > 200 ? '...' : ''),
          emotion: row.emotion,
          sentiment: row.sentiment_label,
          source: row.source,
          source_url: row.source_url || null,
          date: row.date
        });
      }
    }

    // === NEW: Calculate sentiment score (0-900 scale) ===
    // Base = 450 (neutral midpoint)
    // Add: positive% × 4.5 (max +450)
    // Subtract: negative% × 4.5 (max -450)
    const sentimentScore = Math.max(0, Math.min(900,
      450 + (sentimentBreakdown.positive * 4.5) - (sentimentBreakdown.negative * 4.5)
    ));

    // Score label based on score range
    let scoreLabel;
    if (sentimentScore >= 750) {
      scoreLabel = 'Excellent Public Response';
    } else if (sentimentScore >= 650) {
      scoreLabel = 'Positive Public Response';
    } else if (sentimentScore >= 550) {
      scoreLabel = 'Average Public Response';
    } else if (sentimentScore >= 400) {
      scoreLabel = 'Mixed Public Reaction';
    } else {
      scoreLabel = 'Negative Public Sentiment';
    }

    // === NEW: Calculate before/after sentiment ===
    // Sort results by date and split into halves
    const sortedResults = [...allResults].sort((a, b) => new Date(a.date) - new Date(b.date));
    const midpoint = Math.floor(sortedResults.length / 2);

    const beforeResults = sortedResults.slice(0, midpoint);
    const afterResults = sortedResults.slice(midpoint);

    const calculateSentimentPcts = (results) => {
      if (results.length === 0) return { positive: 0, neutral: 0, negative: 0 };
      const counts = { positive: 0, neutral: 0, negative: 0 };
      results.forEach(r => {
        const s = (r.sentiment_label || 'neutral').toLowerCase();
        if (counts.hasOwnProperty(s)) counts[s]++;
        else counts.neutral++;
      });
      return {
        positive: Math.round((counts.positive / results.length) * 100),
        neutral: Math.round((counts.neutral / results.length) * 100),
        negative: Math.round((counts.negative / results.length) * 100)
      };
    };

    const sentimentBefore = calculateSentimentPcts(beforeResults);
    const sentimentAfter = calculateSentimentPcts(afterResults);

    const countSourcesForRows = (results) => {
      const counts = { news: 0, youtube: 0, twitter: 0, instagram: 0 };
      results.forEach((r) => {
        if (Object.prototype.hasOwnProperty.call(counts, r.source)) counts[r.source] += 1;
      });
      return counts;
    };

    const buildProofSnippets = (results, limit = 5) => {
      const proofs = [];
      const seen = new Set();
      const sorted = [...results].sort((a, b) => new Date(b.date) - new Date(a.date));
      for (const row of sorted) {
        if (proofs.length >= limit) break;
        const text = row.text?.substring(0, 200) + (row.text?.length > 200 ? '...' : '');
        if (!text?.trim() || seen.has(text)) continue;
        seen.add(text);
        proofs.push({
          text,
          sentiment: (row.sentiment_label || 'neutral').toLowerCase(),
          source: row.source,
          date: row.date
        });
      }
      return proofs;
    };

    const earlier_evidence = {
      mention_count: beforeResults.length,
      sentiment: sentimentBefore,
      source_breakdown: countSourcesForRows(beforeResults),
      proofs: buildProofSnippets(beforeResults)
    };

    const recent_evidence = {
      mention_count: afterResults.length,
      sentiment: sentimentAfter,
      source_breakdown: countSourcesForRows(afterResults),
      proofs: buildProofSnippets(afterResults)
    };

    // === NEW: Format public reactions ===
    const publicReactions = sampleContent.slice(0, 20).map(item => ({
      sentiment: (item.sentiment || 'neutral').toLowerCase(),
      text: item.text,
      source: (item.source || 'news').toLowerCase(),
      source_url: item.source_url || null
    }));

    // === Generate AI Insight using Gemini ===
    const aiInsight = await generateAIInsight({
      query: q,
      totalMatches,
      sentimentBreakdown,
      sentimentBefore,
      sentimentAfter,
      dominantEmotion,
      emotions,
      sampleContent,
      sourceBreakdown: {
        news: newsResult.rows.length,
        youtube: youtubeResult.rows.length,
        twitter: twitterResult.rows.length,
        instagram: instagramResult.rows.length
      }
    });

    res.json({
      success: true,
      query: q,
      total_matches: totalMatches,
      emotions,
      dominant_emotion: dominantEmotion,
      sentiment_breakdown: sentimentBreakdown,
      sample_content: sampleContent,
      source_breakdown: {
        news: newsResult.rows.length,
        youtube: youtubeResult.rows.length,
        twitter: twitterResult.rows.length,
        instagram: instagramResult.rows.length
      },
      period,
      // Event Impact page fields
      sentiment_score: Math.round(sentimentScore),
      score_label: scoreLabel,
      sentiment_before: sentimentBefore,
      sentiment_after: sentimentAfter,
      earlier_evidence,
      recent_evidence,
      public_reactions: publicReactions,
      // Gemini-powered AI insight
      ai_insight: {
        text: aiInsight.text,
        expected_recovery: aiInsight.expectedRecovery,
        confidence: aiInsight.confidence,
        key_takeaways: aiInsight.keyTakeaways || [],
        recommendations: aiInsight.recommendations || [],
        risk_level: aiInsight.riskLevel || 'medium'
      }
    });
  } catch (error) {
    console.error('Error in topic search:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search topic emotions',
      message: error.message
    });
  }
});

// GET /api/sentiment/emotions/trend - Get emotion trend over time
router.get('/emotions/trend', async (req, res) => {
  try {
    const { constituency_id, period = '7d', emotion } = req.query;

    const periodMap = {
      '24h': { interval: '1 day', groupBy: 'hour' },
      '7d': { interval: '7 days', groupBy: 'day' },
      '30d': { interval: '30 days', groupBy: 'day' },
      '90d': { interval: '90 days', groupBy: 'week' }
    };
    const { interval, groupBy } = periodMap[period] || periodMap['7d'];

    let params = [];
    let whereClause = '';

    if (constituency_id) {
      params.push(constituency_id);
      whereClause = `AND constituency_id = $${params.length}`;
    }

    const dateFormat = groupBy === 'hour'
      ? "DATE_TRUNC('hour', COALESCE(published_at, posted_at))"
      : groupBy === 'week'
      ? "DATE_TRUNC('week', COALESCE(published_at, posted_at))"
      : "DATE(COALESCE(published_at, posted_at))";

    const query = `
      WITH combined_data AS (
        SELECT
          published_at as timestamp,
          sentiment_details->>'emotion' as emotion,
          constituency_id
        FROM news_articles
        WHERE published_at > NOW() - INTERVAL '${interval}'
          AND sentiment_details->>'emotion' IS NOT NULL
          ${whereClause}

        UNION ALL

        SELECT
          posted_at as timestamp,
          sentiment_details->>'emotion' as emotion,
          constituency_id
        FROM social_media_mentions
        WHERE platform = 'youtube'
          AND posted_at > NOW() - INTERVAL '${interval}'
          AND sentiment_details->>'emotion' IS NOT NULL
          ${whereClause}
      )
      SELECT
        ${dateFormat} as date,
        emotion,
        COUNT(*) as count
      FROM combined_data
      GROUP BY ${dateFormat}, emotion
      ORDER BY date ASC, emotion
    `;

    const result = await pool.query(query, params);

    // Group by date and calculate percentages
    const dateGroups = {};
    result.rows.forEach(row => {
      const date = row.date;
      if (!dateGroups[date]) {
        dateGroups[date] = { total: 0, emotions: {} };
      }
      dateGroups[date].emotions[row.emotion] = parseInt(row.count);
      dateGroups[date].total += parseInt(row.count);
    });

    // Convert to array format
    const trend = Object.entries(dateGroups).map(([date, data]) => {
      const emotions = {};
      Object.entries(data.emotions).forEach(([em, count]) => {
        emotions[em] = data.total > 0 ? Math.round((count / data.total) * 100) : 0;
      });
      return {
        date,
        total: data.total,
        ...emotions
      };
    });

    res.json({
      success: true,
      trend,
      period,
      constituency_id: constituency_id || null
    });
  } catch (error) {
    console.error('Error fetching emotion trend:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch emotion trend',
      message: error.message
    });
  }
});

// GET /api/sentiment/forecast - Get sentiment forecast with predictions
// Supports optional district filter for Delhi regions
router.get('/forecast', async (req, res) => {
  try {
    const { q, history = '30', forecast = '14', district } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required',
        message: 'Please provide a search query using the "q" parameter'
      });
    }

    const historyDays = parseInt(history) || 30;
    const forecastDays = parseInt(forecast) || 14;
    const districtFilter = district && district !== 'All Delhi' ? district : null;

    // Generate complete forecast report with optional district filter
    const report = await generateForecastReport(q.trim(), historyDays, forecastDays, districtFilter);

    if (!report.success) {
      return res.json({
        success: false,
        error: report.error,
        message: report.message,
        query: q,
        historical: report.historical || [],
        forecasts: []
      });
    }

    res.json(report);

  } catch (error) {
    console.error('Error generating forecast:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate forecast',
      message: error.message
    });
  }
});

// GET /api/sentiment/ai-insights - Generate real-time AI insight cards for Delhi constituencies
// Uses Gemini to analyze current political landscape and return 3 insight cards
let cachedInsights = null;
let cacheTimestamp = 0;
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

router.get('/ai-insights', async (req, res) => {
  try {
    // Return cached if fresh
    if (cachedInsights && (Date.now() - cacheTimestamp) < CACHE_TTL) {
      return res.json({ success: true, insights: cachedInsights, cached: true });
    }

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ success: false, error: 'Gemini API key not configured' });
    }

    // Try to get real data from DB for context
    let dbContext = '';
    try {
      const newsResult = await pool.query(`
        SELECT title, sentiment, constituency_id, published_at
        FROM news_articles
        WHERE published_at > NOW() - INTERVAL '7 days'
        ORDER BY published_at DESC
        LIMIT 15
      `);
      const socialResult = await pool.query(`
        SELECT content, sentiment, platform, constituency_id, posted_at
        FROM social_media_mentions
        WHERE posted_at > NOW() - INTERVAL '7 days'
        ORDER BY posted_at DESC
        LIMIT 15
      `);
      if (newsResult.rows.length > 0) {
        dbContext += '\nRECENT NEWS ARTICLES:\n' + newsResult.rows.map(r =>
          `- "${r.title}" (${r.sentiment}, constituency ${r.constituency_id})`
        ).join('\n');
      }
      if (socialResult.rows.length > 0) {
        dbContext += '\nRECENT SOCIAL MEDIA:\n' + socialResult.rows.map(r =>
          `- [${r.platform}] "${r.content?.substring(0, 100)}" (${r.sentiment})`
        ).join('\n');
      }
    } catch (dbErr) {
      // DB may not be available, continue with Gemini's knowledge
    }

    const prompt = `You are a real-time political intelligence analyst for Delhi, India (all 70 assembly constituencies from the Feb 2025 election).

Today's date: ${new Date().toISOString().split('T')[0]}

Delhi has 70 assembly constituencies across 11 districts: North Delhi, North West Delhi, West Delhi, South West Delhi, Central Delhi, New Delhi, South Delhi, South East Delhi, East Delhi, Shahdara, and North East Delhi. BJP won 48 seats, AAP won 22 seats. CM is Rekha Gupta (BJP).
${dbContext}

Generate EXACTLY 3 real-time political intelligence insight cards about Delhi. Each card should cover a DIFFERENT district/region and a DIFFERENT issue. Use your knowledge of current Delhi politics, infrastructure, governance issues, and social media trends.

The 3 cards MUST be:
1. One NEGATIVE insight (a problem/crisis/alert) - about a real issue affecting a specific Delhi district
2. One NEUTRAL insight (a shifting trend or developing situation) - about changing sentiment in a specific area
3. One POSITIVE insight (improvement/recovery/success) - about a real achievement or positive trend

Return ONLY valid JSON array (no markdown, no code fences):
[
  {
    "title": "Specific headline about the Delhi constituency/district issue",
    "severity": "negative",
    "trendLabel": "Critical Alert",
    "trendDelta": "+18%",
    "confidence": 85,
    "summary": "2-3 sentence analysis with specific Delhi details, mentioning real constituency names, real MLA names, real local landmarks",
    "keyIssue": "Main issue keyword",
    "regions": ["District Name 1", "District Name 2"],
    "recommendation": "Specific actionable recommendation for political communication",
    "sparkline": [80, 76, 72, 68, 62, 58, 52]
  },
  {
    "title": "Different headline about another Delhi area",
    "severity": "neutral",
    "trendLabel": "Trend Shift",
    "trendDelta": "Shifting",
    "confidence": 78,
    "summary": "2-3 sentences about this specific area with real details",
    "keyIssue": "Different issue keyword",
    "regions": ["Different District"],
    "recommendation": "Specific recommendation",
    "sparkline": [40, 43, 47, 50, 54, 57, 60]
  },
  {
    "title": "Positive headline about Delhi achievement",
    "severity": "positive",
    "trendLabel": "Recovery",
    "trendDelta": "+14%",
    "confidence": 88,
    "summary": "2-3 sentences with real Delhi details",
    "keyIssue": "Positive issue keyword",
    "regions": ["Another District"],
    "recommendation": "How to sustain this positive trend",
    "sparkline": [35, 40, 46, 52, 58, 63, 68]
  }
]

IMPORTANT:
- Use REAL Delhi constituency names, district names, and MLA names from the Feb 2025 election
- Reference REAL local issues (water, roads, pollution, metro, healthcare, education, etc.)
- Make sparkline arrays reflect the trend (descending for negative, rising for positive, mixed for neutral)
- Each insight must be about a DIFFERENT Delhi district
- trendDelta should be a percentage for negative/positive, "Shifting" for neutral
- confidence should be 75-92
- Return ONLY the JSON array`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
            maxOutputTokens: 2048,
          },
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
          ],
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API returned ${response.status}`);
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Empty Gemini response');

    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('No JSON array in response');

    const insights = JSON.parse(jsonMatch[0]);

    if (!Array.isArray(insights) || insights.length < 3) {
      throw new Error('Expected 3 insights');
    }

    // Cache the result
    cachedInsights = insights.slice(0, 3);
    cacheTimestamp = Date.now();

    res.json({ success: true, insights: cachedInsights, cached: false });
  } catch (error) {
    console.error('Error generating AI insights:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate AI insights',
      message: error.message
    });
  }
});

export default router;
