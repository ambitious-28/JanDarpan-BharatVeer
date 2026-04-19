import { pool } from '../api-server.js';
import cron from 'node-cron';

/**
 * Calculate CIBIL-style sentiment score (0-900)
 * Formula: 900 * ((positive% - negative%) / 200) + 450
 * - 100% positive = 900
 * - 50/50 split = 450
 * - 100% negative = 0
 */
function calculateSentimentScore(positivePct, negativePct) {
  const score = 900 * ((positivePct - negativePct) / 200) + 450;
  return Math.round(Math.max(0, Math.min(900, score)));
}

/**
 * Aggregate sentiment for a single constituency based on news articles
 */
export async function aggregateConstituencySentiment(constituencyId, timePeriod = '24h') {
  try {
    // Parse time period
    const hoursMap = {
      '1h': 1,
      '24h': 24,
      '7d': 24 * 7,
      '30d': 24 * 30,
    };
    const hours = hoursMap[timePeriod] || 24;

    // Get sentiment breakdown from news articles AND YouTube comments
    const result = await pool.query(`
      SELECT
        sentiment,
        COUNT(*) as count,
        AVG(sentiment_confidence) as avg_confidence,
        'news' as source
      FROM news_articles
      WHERE constituency_id = $1
        AND published_at > NOW() - INTERVAL '${hours} hours'
      GROUP BY sentiment

      UNION ALL

      SELECT
        sentiment,
        COUNT(*) as count,
        AVG(sentiment_confidence) as avg_confidence,
        'youtube' as source
      FROM social_media_mentions
      WHERE constituency_id = $1
        AND platform = 'youtube'
        AND posted_at > NOW() - INTERVAL '${hours} hours'
      GROUP BY sentiment
    `, [constituencyId]);

    if (result.rows.length === 0) {
      console.log(`No news data for constituency ${constituencyId} in last ${timePeriod}`);
      return null;
    }

    // Calculate totals and percentages
    const total = result.rows.reduce((sum, row) => sum + parseInt(row.count), 0);

    if (total === 0) {
      return null;
    }

    const sentimentCounts = {
      positive: 0,
      neutral: 0,
      negative: 0,
    };

    const sourceCounts = {
      news: 0,
      youtube: 0,
    };

    result.rows.forEach(row => {
      const sentiment = row.sentiment;
      const count = parseInt(row.count);
      const source = row.source;

      sentimentCounts[sentiment] = (sentimentCounts[sentiment] || 0) + count;
      sourceCounts[source] = (sourceCounts[source] || 0) + count;
    });

    const positivePct = (sentimentCounts.positive / total) * 100;
    const neutralPct = (sentimentCounts.neutral / total) * 100;
    const negativePct = (sentimentCounts.negative / total) * 100;

    // Calculate sentiment score
    const sentimentScore = calculateSentimentScore(positivePct, negativePct);

    // Calculate confidence based on data volume
    // More data = higher confidence
    let confidenceScore = Math.min(95, 50 + (total * 5)); // 50% base + 5% per article, max 95%

    // Insert or update sentiment report
    const insertResult = await pool.query(`
      INSERT INTO sentiment_reports (
        constituency_id,
        sentiment_score,
        positive_pct,
        neutral_pct,
        negative_pct,
        data_points_count,
        source_breakdown,
        confidence_score,
        time_period,
        recorded_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
      RETURNING id
    `, [
      constituencyId,
      sentimentScore,
      positivePct.toFixed(2),
      neutralPct.toFixed(2),
      negativePct.toFixed(2),
      total,
      JSON.stringify(sourceCounts),
      confidenceScore.toFixed(2),
      timePeriod,
    ]);

    console.log(
      `✅ Constituency ${constituencyId}: Score ${sentimentScore} (${positivePct.toFixed(1)}% pos, ${negativePct.toFixed(1)}% neg) from ${total} data points (${sourceCounts.news} news, ${sourceCounts.youtube} YouTube)`
    );

    return {
      id: insertResult.rows[0].id,
      constituencyId,
      sentimentScore,
      positivePct: parseFloat(positivePct.toFixed(2)),
      neutralPct: parseFloat(neutralPct.toFixed(2)),
      negativePct: parseFloat(negativePct.toFixed(2)),
      dataPointsCount: total,
      confidenceScore: parseFloat(confidenceScore.toFixed(2)),
    };
  } catch (error) {
    console.error(`Error aggregating sentiment for constituency ${constituencyId}:`, error.message);
    throw error;
  }
}

/**
 * Aggregate sentiment for all constituencies that have news data
 */
export async function aggregateAllConstituencies() {
  try {
    console.log('\n📊 Starting sentiment aggregation for all constituencies...');

    // Get constituencies that have news articles or YouTube comments in last 24 hours
    const constituenciesResult = await pool.query(`
      SELECT constituency_id, SUM(count) as data_count
      FROM (
        SELECT constituency_id, COUNT(*) as count
        FROM news_articles
        WHERE constituency_id IS NOT NULL
          AND published_at > NOW() - INTERVAL '24 hours'
        GROUP BY constituency_id

        UNION ALL

        SELECT constituency_id, COUNT(*) as count
        FROM social_media_mentions
        WHERE constituency_id IS NOT NULL
          AND platform = 'youtube'
          AND posted_at > NOW() - INTERVAL '24 hours'
        GROUP BY constituency_id
      ) combined
      GROUP BY constituency_id
      ORDER BY data_count DESC
    `);

    const constituencies = constituenciesResult.rows;

    if (constituencies.length === 0) {
      console.log('⚠️ No constituencies with news or YouTube data in last 24 hours');
      return { processed: 0, successful: 0, failed: 0 };
    }

    console.log(`Found ${constituencies.length} constituencies with news/YouTube data`);

    let successful = 0;
    let failed = 0;

    // Process each constituency
    for (const { constituency_id, data_count } of constituencies) {
      try {
        await aggregateConstituencySentiment(constituency_id, '24h');
        successful++;
      } catch (error) {
        console.error(`Failed to aggregate constituency ${constituency_id}:`, error.message);
        failed++;
      }
    }

    console.log(`\n✅ Sentiment aggregation complete: ${successful} successful, ${failed} failed\n`);

    return {
      processed: constituencies.length,
      successful,
      failed,
    };
  } catch (error) {
    console.error('Error in aggregateAllConstituencies:', error);
    throw error;
  }
}

/**
 * Get aggregated sentiment for a constituency
 */
export async function getConstituencySentiment(constituencyId, timePeriod = '24h') {
  try {
    const result = await pool.query(`
      SELECT
        sr.*,
        c.name as constituency_name,
        c.district
      FROM sentiment_reports sr
      JOIN constituencies c ON sr.constituency_id = c.id
      WHERE sr.constituency_id = $1
        AND sr.time_period = $2
      ORDER BY sr.recorded_at DESC
      LIMIT 1
    `, [constituencyId, timePeriod]);

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('Error getting constituency sentiment:', error);
    throw error;
  }
}

/**
 * Get trend data for a constituency (last 7 days)
 */
export async function getConstituencySentimentTrend(constituencyId) {
  try {
    const result = await pool.query(`
      SELECT
        DATE(recorded_at) as date,
        AVG(sentiment_score) as avg_score,
        AVG(positive_pct) as avg_positive,
        AVG(neutral_pct) as avg_neutral,
        AVG(negative_pct) as avg_negative,
        SUM(data_points_count) as total_articles
      FROM sentiment_reports
      WHERE constituency_id = $1
        AND recorded_at > NOW() - INTERVAL '7 days'
      GROUP BY DATE(recorded_at)
      ORDER BY date ASC
    `, [constituencyId]);

    return result.rows;
  } catch (error) {
    console.error('Error getting sentiment trend:', error);
    throw error;
  }
}

/**
 * Get overall sentiment summary across all constituencies
 */
export async function getOverallSentimentSummary() {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(DISTINCT constituency_id) as constituencies_tracked,
        AVG(sentiment_score) as avg_score,
        AVG(positive_pct) as avg_positive,
        AVG(neutral_pct) as avg_neutral,
        AVG(negative_pct) as avg_negative,
        SUM(data_points_count) as total_data_points,
        AVG(confidence_score) as avg_confidence
      FROM sentiment_reports
      WHERE time_period = '24h'
        AND recorded_at > NOW() - INTERVAL '2 hours'
    `);

    if (result.rows.length === 0 || result.rows[0].constituencies_tracked === null) {
      return null;
    }

    return {
      constituenciesTracked: parseInt(result.rows[0].constituencies_tracked),
      avgScore: parseFloat(result.rows[0].avg_score).toFixed(0),
      avgPositive: parseFloat(result.rows[0].avg_positive).toFixed(2),
      avgNeutral: parseFloat(result.rows[0].avg_neutral).toFixed(2),
      avgNegative: parseFloat(result.rows[0].avg_negative).toFixed(2),
      totalDataPoints: parseInt(result.rows[0].total_data_points),
      avgConfidence: parseFloat(result.rows[0].avg_confidence).toFixed(2),
    };
  } catch (error) {
    console.error('Error getting overall sentiment summary:', error);
    throw error;
  }
}

/**
 * Initialize sentiment aggregation with scheduled jobs
 */
export function startSentimentAggregation() {
  console.log('🎯 Initializing sentiment aggregation service...');

  // Run immediately on startup
  setTimeout(() => {
    aggregateAllConstituencies().catch(err =>
      console.error('Error in initial aggregation:', err)
    );
  }, 5000); // Wait 5 seconds for server to fully start

  // Schedule to run every hour
  cron.schedule('0 * * * *', () => {
    console.log('⏰ Scheduled sentiment aggregation starting...');
    aggregateAllConstituencies().catch(err =>
      console.error('Error in scheduled aggregation:', err)
    );
  });

  console.log('✅ Sentiment aggregation service started');
  console.log('   - Initial aggregation in 5 seconds');
  console.log('   - Scheduled to run every hour');
}
