/**
 * Forecast Engine - Sentiment Prediction Service
 *
 * Uses Double Exponential Smoothing (Holt's Method) for time-series forecasting
 * Predicts sentiment trends 7-14 days ahead with confidence intervals
 */

import { pool } from '../api-server.js';

/**
 * Add days to a date
 */
function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Calculate standard deviation
 */
function calculateStdDev(arr) {
  const n = arr.length;
  if (n === 0) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / n;
  const squaredDiffs = arr.map(x => Math.pow(x - mean, 2));
  return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / n);
}

/**
 * Double Exponential Smoothing (Holt's Method)
 * Accounts for both level and trend in time series
 * Now works with ANY amount of data (minimum 1 day)
 *
 * @param {Array} historicalData - Array of { date, sentiment_score, positive, neutral, negative }
 * @param {number} daysAhead - Number of days to forecast (default: 14, but limited by data available)
 * @returns {Object} Forecast results with predictions, trend, and risk signals
 */
export function forecastSentiment(historicalData, daysAhead = 14) {
  if (!historicalData || historicalData.length === 0) {
    return {
      error: 'No data',
      message: 'No historical data available',
      forecasts: [],
      trend: null
    };
  }

  const n = historicalData.length;

  // Scale forecast days based on available data
  // With limited data, we can only reliably predict a shorter horizon
  const maxForecastDays = Math.min(daysAhead, Math.max(2, n)); // At least 2 days forecast, max = data days or requested
  const actualForecastDays = n >= 7 ? daysAhead : maxForecastDays;

  const data = historicalData.map(d => parseFloat(d.sentiment_score) || 450);

  // Smoothing parameters - adjust based on data amount
  // With less data, we use higher alpha (more reactive) and lower beta (more stable trend)
  const alpha = n >= 7 ? 0.3 : 0.5; // Level smoothing
  const beta = n >= 7 ? 0.1 : 0.05;  // Trend smoothing

  // Initialize level and trend
  let level = data[0];
  let trend = n > 1 ? (data[n - 1] - data[0]) / n : 0; // No trend if only 1 data point

  // Apply smoothing to historical data
  const smoothedValues = [level];
  for (let i = 1; i < n; i++) {
    const prevLevel = level;
    level = alpha * data[i] + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
    smoothedValues.push(level);
  }

  // Calculate residuals and standard deviation for confidence bands
  const residuals = data.map((d, i) => d - smoothedValues[i]);
  const stdDev = calculateStdDev(residuals);

  // Generate forecasts
  const forecasts = [];
  const today = new Date();

  // Base confidence depends on how much data we have
  const baseConfidence = n >= 7 ? 92 : Math.min(85, 50 + n * 5); // More data = higher confidence
  const confidenceDecay = n >= 7 ? 3 : 5; // Faster decay with less data

  for (let i = 1; i <= actualForecastDays; i++) {
    const predicted = level + (trend * i);
    const confidence = Math.max(40, baseConfidence - (i * confidenceDecay));

    // Confidence bands widen over time (uncertainty grows)
    // Wider bands with less historical data
    const uncertaintyMultiplier = n >= 7 ? 1.96 : 2.5;
    const bandWidth = stdDev * uncertaintyMultiplier * Math.sqrt(i);

    forecasts.push({
      day: i,
      date: addDays(today, i).toISOString().split('T')[0],
      predicted: Math.round(Math.max(0, Math.min(900, predicted))),
      upper_bound: Math.round(Math.min(900, predicted + bandWidth)),
      lower_bound: Math.round(Math.max(0, predicted - bandWidth)),
      confidence: Math.round(confidence)
    });
  }

  // Determine trend direction and velocity
  const trendDirection = trend > 2 ? 'positive' : trend < -2 ? 'negative' : 'stable';
  const weeklyChange = level > 0 ? ((trend * 7) / level * 100).toFixed(1) : '0.0';

  // Calculate volatility (coefficient of variation)
  const volatility = level > 0 ? (stdDev / level * 100).toFixed(1) : '0.0';
  const volatilityLevel = parseFloat(volatility) > 15 ? 'high' : parseFloat(volatility) > 8 ? 'medium' : 'low';

  return {
    forecasts,
    current_score: Math.round(data[n - 1]),
    trend: {
      direction: trendDirection,
      velocity: Math.abs(trend).toFixed(2),
      weekly_change: `${trend >= 0 ? '+' : ''}${weeklyChange}%`,
      daily_change: trend.toFixed(2)
    },
    volatility: {
      level: volatilityLevel,
      value: `${volatility}%`,
      std_dev: stdDev.toFixed(2)
    },
    model: {
      name: 'Double Exponential Smoothing (Holt)',
      alpha,
      beta,
      data_points: n
    }
  };
}

/**
 * Detect risk signals in sentiment data
 *
 * @param {Array} historicalData - Array of sentiment data
 * @param {Object} forecast - Forecast results from forecastSentiment
 * @returns {Array} Array of risk alerts
 */
export function detectRiskSignals(historicalData, forecast) {
  const alerts = [];
  const n = historicalData.length;

  if (n < 3) return alerts;

  // Check for consecutive decline (3+ days)
  let consecutiveDecline = 0;
  for (let i = n - 1; i > 0 && consecutiveDecline < 5; i--) {
    const current = parseFloat(historicalData[i].sentiment_score);
    const previous = parseFloat(historicalData[i - 1].sentiment_score);
    if (current < previous) {
      consecutiveDecline++;
    } else {
      break;
    }
  }

  if (consecutiveDecline >= 3) {
    alerts.push({
      type: 'declining_trend',
      severity: consecutiveDecline >= 5 ? 'high' : 'medium',
      message: `Sentiment has declined for ${consecutiveDecline} consecutive days`,
      recommendation: 'Review recent negative coverage and consider counter-messaging'
    });
  }

  // Check for negative emotion spike
  const latestEmotions = historicalData[n - 1];
  if (latestEmotions.negative && parseFloat(latestEmotions.negative) > 40) {
    alerts.push({
      type: 'negative_spike',
      severity: parseFloat(latestEmotions.negative) > 50 ? 'high' : 'medium',
      message: `Negative sentiment at ${latestEmotions.negative}% (above 40% threshold)`,
      recommendation: 'Identify negative drivers and prepare response strategy'
    });
  }

  // Check for low sentiment score (crisis zone)
  const currentScore = parseFloat(historicalData[n - 1].sentiment_score);
  if (currentScore < 400) {
    alerts.push({
      type: 'crisis_zone',
      severity: currentScore < 300 ? 'critical' : 'high',
      message: `Sentiment score at ${Math.round(currentScore)} (crisis zone < 400)`,
      recommendation: 'Immediate attention required - activate crisis communication'
    });
  }

  // Check if forecast predicts decline
  if (forecast && forecast.forecasts && forecast.forecasts.length > 0) {
    const forecast7d = forecast.forecasts.find(f => f.day === 7);
    if (forecast7d && forecast7d.predicted < currentScore - 30) {
      alerts.push({
        type: 'predicted_decline',
        severity: 'medium',
        message: `Sentiment predicted to drop to ${forecast7d.predicted} in 7 days`,
        recommendation: 'Proactive messaging recommended to reverse trend'
      });
    }
  }

  // No alerts = stable
  if (alerts.length === 0) {
    alerts.push({
      type: 'stable',
      severity: 'none',
      message: 'Sentiment is stable - no risk signals detected',
      recommendation: 'Continue current strategy and monitoring'
    });
  }

  return alerts;
}

/** Minimum distinct days and total mentions before escalating fallback (relaxed for higher recall) */
const MIN_SUFFICIENT_DAYS = 2;
const MIN_SUFFICIENT_MENTIONS = 6;

/**
 * Whether aggregated historical data is dense enough for a reliable forecast.
 * @param {Object} topicData - Result shape from getHistoricalSentimentData
 */
export function isRetrievalSufficient(topicData) {
  if (!topicData?.success || !topicData.historical?.length) return false;
  const days = topicData.data_points || 0;
  const mentions = topicData.source_totals?.total ?? 0;
  return days >= MIN_SUFFICIENT_DAYS && mentions >= MIN_SUFFICIENT_MENTIONS;
}

/**
 * Merge two topicData results by total mentions (keeps richer retrieval).
 */
function pickRicherTopicData(a, b) {
  if (!a?.success || !a.historical?.length) return b;
  if (!b?.success || !b.historical?.length) return a;
  const ta = a.source_totals?.total ?? 0;
  const tb = b.source_totals?.total ?? 0;
  if (tb > ta) return b;
  if (ta > tb) return a;
  return (a.data_points || 0) >= (b.data_points || 0) ? a : b;
}

/**
 * Get historical sentiment data for forecasting with token match scoring (Event Impact–style).
 * Rows must match at least minRequiredTerms distinct query tokens (LIKE on title/content or content).
 *
 * @param {string} query - Search query (topic)
 * @param {number} days - Number of days of history (default: 30)
 * @param {string|null} district - Optional district filter (e.g., "North Delhi", "South Delhi"); null = all Delhi
 * @param {number} minRequiredTerms - Minimum number of query tokens that must match per row
 * @returns {Object} Historical data with daily aggregates
 */
export async function getHistoricalSentimentData(query, days = 30, district = null, minRequiredTerms = 1) {
  const searchTerms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (searchTerms.length === 0) {
    return {
      success: true,
      query,
      district: district || 'All Delhi',
      days,
      data_points: 0,
      historical: [],
      source_totals: { news: 0, youtube: 0, twitter: 0, instagram: 0, total: 0 },
    };
  }

  const searchPatterns = searchTerms.map((term) => `%${term}%`);
  const termCount = searchPatterns.length;
  const minReq = Math.min(Math.max(1, minRequiredTerms), termCount);

  // Include metadata fields so short YouTube/news posts still match by tags/title/context.
  const newsMatchScoreExpr = searchPatterns
    .map(
      (_, i) =>
        `CASE WHEN (
          LOWER(title) LIKE $${i + 1}
          OR LOWER(COALESCE(content, '')) LIKE $${i + 1}
          OR LOWER(COALESCE(excerpt, '')) LIKE $${i + 1}
          OR LOWER(COALESCE(source_name, '')) LIKE $${i + 1}
          OR LOWER(COALESCE(array_to_string(COALESCE(topics, ARRAY[]::text[]), ' '), '')) LIKE $${i + 1}
          OR LOWER(COALESCE(array_to_string(COALESCE(keywords, ARRAY[]::text[]), ' '), '')) LIKE $${i + 1}
          OR LOWER(COALESCE(entities::text, '')) LIKE $${i + 1}
        ) THEN 1 ELSE 0 END`,
    )
    .join(' + ');

  const socialMatchScoreExpr = searchPatterns
    .map(
      (_, i) =>
        `CASE WHEN (
          LOWER(COALESCE(content, '')) LIKE $${i + 1}
          OR LOWER(COALESCE(author_handle, '')) LIKE $${i + 1}
          OR LOWER(COALESCE(array_to_string(COALESCE(topics, ARRAY[]::text[]), ' '), '')) LIKE $${i + 1}
          OR LOWER(COALESCE(array_to_string(COALESCE(keywords, ARRAY[]::text[]), ' '), '')) LIKE $${i + 1}
          OR LOWER(COALESCE(array_to_string(COALESCE(hashtags, ARRAY[]::text[]), ' '), '')) LIKE $${i + 1}
          OR LOWER(COALESCE(sentiment_details->>'video_title', '')) LIKE $${i + 1}
          OR LOWER(COALESCE(sentiment_details->>'title', '')) LIKE $${i + 1}
          OR LOWER(COALESCE(sentiment_details->>'description', '')) LIKE $${i + 1}
          OR LOWER(COALESCE(post_url, '')) LIKE $${i + 1}
        ) THEN 1 ELSE 0 END`,
    )
    .join(' + ');

  // Build district filter clause if specified
  const hasDistrictFilter = district && district !== 'All Delhi' && district !== '';
  const districtParam = hasDistrictFilter ? district : null;
  const districtParamIndex = searchPatterns.length + 1;

  try {
    // Query news articles aggregated by day
    const newsDistrictFilter = hasDistrictFilter
      ? `AND EXISTS (
          SELECT 1 FROM constituencies c
          WHERE c.id = news_articles.constituency_id AND c.district = $${districtParamIndex}
        )`
      : '';

    const newsQuery = `
      SELECT
        DATE(published_at) as date,
        COUNT(*) as count,
        AVG(CASE
          WHEN sentiment = 'positive' THEN 1
          WHEN sentiment = 'negative' THEN -1
          ELSE 0
        END) as sentiment_avg,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count
      FROM news_articles
      WHERE published_at > NOW() - INTERVAL '${days} days'
        AND ((${newsMatchScoreExpr}) >= ${minReq})
        ${newsDistrictFilter}
      GROUP BY DATE(published_at)
      ORDER BY date ASC
    `;

    // Query social media aggregated by day (all platforms)
    const socialDistrictFilter = hasDistrictFilter
      ? `AND EXISTS (
          SELECT 1 FROM constituencies c
          WHERE c.id = social_media_mentions.constituency_id AND c.district = $${districtParamIndex}
        )`
      : '';

    const socialQuery = `
      SELECT
        DATE(posted_at) as date,
        COUNT(*) as count,
        AVG(CASE
          WHEN sentiment = 'positive' THEN 1
          WHEN sentiment = 'negative' THEN -1
          ELSE 0
        END) as sentiment_avg,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        platform
      FROM social_media_mentions
      WHERE posted_at > NOW() - INTERVAL '${days} days'
        AND ((${socialMatchScoreExpr}) >= ${minReq})
        ${socialDistrictFilter}
      GROUP BY DATE(posted_at), platform
      ORDER BY date ASC
    `;

    // Build params array
    const newsParams = hasDistrictFilter ? [...searchPatterns, districtParam] : searchPatterns;
    const socialParams = hasDistrictFilter ? [...searchPatterns, districtParam] : searchPatterns;

    const [newsResult, socialResult] = await Promise.all([
      pool.query(newsQuery, newsParams),
      pool.query(socialQuery, socialParams),
    ]);

    // Combine and aggregate by date
    const dateMap = new Map();

    // Process news
    for (const row of newsResult.rows) {
      const dateStr = row.date.toISOString().split('T')[0];
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          date: dateStr,
          news_count: 0,
          youtube_count: 0,
          twitter_count: 0,
          instagram_count: 0,
          total_positive: 0,
          total_neutral: 0,
          total_negative: 0,
          total_count: 0
        });
      }
      const entry = dateMap.get(dateStr);
      entry.news_count = parseInt(row.count);
      entry.total_positive += parseInt(row.positive_count);
      entry.total_neutral += parseInt(row.neutral_count);
      entry.total_negative += parseInt(row.negative_count);
      entry.total_count += parseInt(row.count);
    }

    // Process social media
    for (const row of socialResult.rows) {
      const dateStr = row.date.toISOString().split('T')[0];
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          date: dateStr,
          news_count: 0,
          youtube_count: 0,
          twitter_count: 0,
          instagram_count: 0,
          total_positive: 0,
          total_neutral: 0,
          total_negative: 0,
          total_count: 0
        });
      }
      const entry = dateMap.get(dateStr);

      // Add to platform-specific count
      if (row.platform === 'youtube') entry.youtube_count = parseInt(row.count);
      else if (row.platform === 'twitter') entry.twitter_count = parseInt(row.count);
      else if (row.platform === 'instagram') entry.instagram_count = parseInt(row.count);

      entry.total_positive += parseInt(row.positive_count);
      entry.total_neutral += parseInt(row.neutral_count);
      entry.total_negative += parseInt(row.negative_count);
      entry.total_count += parseInt(row.count);
    }

    // Convert to array and calculate sentiment scores
    const historicalData = Array.from(dateMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(entry => {
        const total = entry.total_count || 1;
        const positive = (entry.total_positive / total) * 100;
        const neutral = (entry.total_neutral / total) * 100;
        const negative = (entry.total_negative / total) * 100;

        // Calculate CIBIL-style score (0-900)
        const sentimentScore = 450 + (positive * 4.5) - (negative * 4.5);

        return {
          date: entry.date,
          sentiment_score: Math.round(Math.max(0, Math.min(900, sentimentScore))),
          positive: Math.round(positive),
          neutral: Math.round(neutral),
          negative: Math.round(negative),
          total_mentions: entry.total_count,
          sources: {
            news: entry.news_count,
            youtube: entry.youtube_count,
            twitter: entry.twitter_count,
            instagram: entry.instagram_count
          }
        };
      });

    // Calculate totals
    const totals = historicalData.reduce((acc, day) => {
      acc.news += day.sources.news;
      acc.youtube += day.sources.youtube;
      acc.twitter += day.sources.twitter;
      acc.instagram += day.sources.instagram;
      acc.total += day.total_mentions;
      return acc;
    }, { news: 0, youtube: 0, twitter: 0, instagram: 0, total: 0 });

    return {
      success: true,
      query,
      district: district || 'All Delhi',
      days,
      data_points: historicalData.length,
      historical: historicalData,
      source_totals: totals
    };

  } catch (error) {
    console.error('Error fetching historical sentiment data:', error);
    return {
      success: false,
      error: error.message,
      historical: []
    };
  }
}

/**
 * Get ALL sentiment data without keyword filtering (for fallback)
 *
 * @param {number} days - Number of days of history (default: 30)
 * @param {string} district - Optional district filter
 * @returns {Object} Historical data with daily aggregates (all data, no keyword filter)
 */
export async function getAllSentimentData(days = 30, district = null) {
  const hasDistrictFilter = district && district !== 'All Delhi' && district !== '';

  try {
    // Query ALL news articles aggregated by day (no keyword filter)
    const newsDistrictFilter = hasDistrictFilter
      ? `AND EXISTS (
          SELECT 1 FROM constituencies c
          WHERE c.id = news_articles.constituency_id AND c.district = $1
        )`
      : '';

    const newsQuery = `
      SELECT
        DATE(published_at) as date,
        COUNT(*) as count,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count
      FROM news_articles
      WHERE published_at > NOW() - INTERVAL '${days} days'
        ${newsDistrictFilter}
      GROUP BY DATE(published_at)
      ORDER BY date ASC
    `;

    // Query ALL social media aggregated by day (no keyword filter)
    const socialDistrictFilter = hasDistrictFilter
      ? `AND EXISTS (
          SELECT 1 FROM constituencies c
          WHERE c.id = social_media_mentions.constituency_id AND c.district = $1
        )`
      : '';

    const socialQuery = `
      SELECT
        DATE(posted_at) as date,
        COUNT(*) as count,
        COUNT(*) FILTER (WHERE sentiment = 'positive') as positive_count,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as neutral_count,
        COUNT(*) FILTER (WHERE sentiment = 'negative') as negative_count,
        platform
      FROM social_media_mentions
      WHERE posted_at > NOW() - INTERVAL '${days} days'
        ${socialDistrictFilter}
      GROUP BY DATE(posted_at), platform
      ORDER BY date ASC
    `;

    const params = hasDistrictFilter ? [district] : [];

    const [newsResult, socialResult] = await Promise.all([
      pool.query(newsQuery, params),
      pool.query(socialQuery, params)
    ]);

    // Combine and aggregate by date (same logic as getHistoricalSentimentData)
    const dateMap = new Map();

    for (const row of newsResult.rows) {
      const dateStr = row.date.toISOString().split('T')[0];
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          date: dateStr,
          news_count: 0, youtube_count: 0, twitter_count: 0, instagram_count: 0,
          total_positive: 0, total_neutral: 0, total_negative: 0, total_count: 0
        });
      }
      const entry = dateMap.get(dateStr);
      entry.news_count = parseInt(row.count);
      entry.total_positive += parseInt(row.positive_count);
      entry.total_neutral += parseInt(row.neutral_count);
      entry.total_negative += parseInt(row.negative_count);
      entry.total_count += parseInt(row.count);
    }

    for (const row of socialResult.rows) {
      const dateStr = row.date.toISOString().split('T')[0];
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          date: dateStr,
          news_count: 0, youtube_count: 0, twitter_count: 0, instagram_count: 0,
          total_positive: 0, total_neutral: 0, total_negative: 0, total_count: 0
        });
      }
      const entry = dateMap.get(dateStr);
      if (row.platform === 'youtube') entry.youtube_count = parseInt(row.count);
      else if (row.platform === 'twitter') entry.twitter_count = parseInt(row.count);
      else if (row.platform === 'instagram') entry.instagram_count = parseInt(row.count);
      entry.total_positive += parseInt(row.positive_count);
      entry.total_neutral += parseInt(row.neutral_count);
      entry.total_negative += parseInt(row.negative_count);
      entry.total_count += parseInt(row.count);
    }

    const historicalData = Array.from(dateMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(entry => {
        const total = entry.total_count || 1;
        const positive = (entry.total_positive / total) * 100;
        const neutral = (entry.total_neutral / total) * 100;
        const negative = (entry.total_negative / total) * 100;
        const sentimentScore = 450 + (positive * 4.5) - (negative * 4.5);

        return {
          date: entry.date,
          sentiment_score: Math.round(Math.max(0, Math.min(900, sentimentScore))),
          positive: Math.round(positive),
          neutral: Math.round(neutral),
          negative: Math.round(negative),
          total_mentions: entry.total_count,
          sources: {
            news: entry.news_count,
            youtube: entry.youtube_count,
            twitter: entry.twitter_count,
            instagram: entry.instagram_count
          }
        };
      });

    const totals = historicalData.reduce((acc, day) => {
      acc.news += day.sources.news;
      acc.youtube += day.sources.youtube;
      acc.twitter += day.sources.twitter;
      acc.instagram += day.sources.instagram;
      acc.total += day.total_mentions;
      return acc;
    }, { news: 0, youtube: 0, twitter: 0, instagram: 0, total: 0 });

    return {
      success: true,
      query: null, // No keyword filter
      district: district || 'All Delhi',
      days,
      data_points: historicalData.length,
      historical: historicalData,
      source_totals: totals
    };

  } catch (error) {
    console.error('Error fetching all sentiment data:', error);
    return { success: false, error: error.message, historical: [] };
  }
}

/**
 * Try decreasing match strictness (min token matches) until retrieval is sufficient or best partial is found.
 */
async function tryAdaptiveHistoricalRetrieval(query, days, district) {
  const searchTerms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (searchTerms.length === 0) {
    return {
      success: true,
      query,
      district: district || 'All Delhi',
      days,
      data_points: 0,
      historical: [],
      source_totals: { news: 0, youtube: 0, twitter: 0, instagram: 0, total: 0 },
    };
  }

  const termCount = searchTerms.length;
  // Looser than topic-search: favor recall (e.g. 2-word queries start at 1-of-2, not 2-of-2)
  const initialMin =
    termCount <= 1 ? 1 : Math.max(1, Math.ceil(termCount * 0.35));

  let bestPartial = null;

  for (let minReq = initialMin; minReq >= 1; minReq--) {
    const data = await getHistoricalSentimentData(query, days, district, minReq);
    if (!data.success) continue;
    if (isRetrievalSufficient(data)) return data;
    bestPartial = pickRicherTopicData(bestPartial, data);
  }

  if (bestPartial?.historical?.length) return bestPartial;

  const last = await getHistoricalSentimentData(query, days, district, 1);
  return last.success !== false ? last : bestPartial;
}

function buildTopicForecastResponse(topicData, forecastDays, query, districtLabel, dataMode, dataNote) {
  const forecast = forecastSentiment(topicData.historical, forecastDays);
  const riskAlerts = detectRiskSignals(topicData.historical, forecast);
  return {
    success: true,
    data_mode: dataMode,
    data_note: dataNote,
    query,
    district: districtLabel,
    generated_at: new Date().toISOString(),
    data_points: topicData.data_points,
    source_breakdown: topicData.source_totals,
    historical: topicData.historical,
    current_score: forecast.current_score,
    forecasts: forecast.forecasts,
    trend: forecast.trend,
    volatility: forecast.volatility,
    risk_alerts: riskAlerts,
    model: forecast.model,
  };
}

/**
 * Generate complete forecast report
 * Staged retrieval (keyword + district + history → relax → all-Delhi → extended → all-data fallback)
 *
 * @param {string} query - Search query (topic)
 * @param {number} historyDays - Days of history (default: 30)
 * @param {number} forecastDays - Days to forecast (default: 14)
 * @param {string} district - Optional district filter
 * @returns {Object} Complete forecast report (always success: true)
 */
export async function generateForecastReport(query, historyDays = 30, forecastDays = 14, district = null) {
  const districtLabel = district || 'All Delhi';
  const historyNum = parseInt(String(historyDays), 10);
  const safeHistory = Number.isFinite(historyNum) && historyNum > 0 ? historyNum : 30;
  const extendedDays = Math.max(safeHistory, 120);

  // Stages: district+window → district+extended → all Delhi+window → all Delhi+extended
  let topicData = await tryAdaptiveHistoricalRetrieval(query, safeHistory, district);

  if (!isRetrievalSufficient(topicData)) {
    topicData = pickRicherTopicData(topicData, await tryAdaptiveHistoricalRetrieval(query, extendedDays, district));
  }

  if (!isRetrievalSufficient(topicData)) {
    topicData = pickRicherTopicData(topicData, await tryAdaptiveHistoricalRetrieval(query, safeHistory, null));
  }

  if (!isRetrievalSufficient(topicData)) {
    topicData = pickRicherTopicData(topicData, await tryAdaptiveHistoricalRetrieval(query, extendedDays, null));
  }

  const allScoped = await getAllSentimentData(safeHistory, district);
  const allWide = await getAllSentimentData(extendedDays, null);
  const allData = pickRicherTopicData(allScoped, allWide);

  const topicHasRows = topicData?.success && topicData.historical?.length > 0;
  const topicTotals = topicData?.source_totals?.total ?? 0;
  const allTotals = allData?.source_totals?.total ?? 0;

  if (isRetrievalSufficient(topicData)) {
    const dataPoints = topicData.data_points || 0;
    let dataMode = 'full';
    let dataNote = null;
    if (dataPoints < 7) {
      dataMode = 'limited';
      dataNote = `Based on ${dataPoints} day${dataPoints > 1 ? 's' : ''} of data. Forecast accuracy improves with more data.`;
    }
    return buildTopicForecastResponse(topicData, forecastDays, query, districtLabel, dataMode, dataNote);
  }

  // Prefer non-keyword aggregate when it clearly has more volume (recall)
  if (allData?.historical?.length > 0 && (!topicHasRows || allTotals > topicTotals)) {
    const forecast = forecastSentiment(allData.historical, forecastDays);
    const riskAlerts = detectRiskSignals(allData.historical, forecast);
    return {
      success: true,
      data_mode: 'fallback',
      data_note: `Broader sample used for "${query}" in ${districtLabel}.`,
      query,
      district: districtLabel,
      generated_at: new Date().toISOString(),
      data_points: allData.data_points,
      source_breakdown: allData.source_totals,
      historical: allData.historical,
      current_score: forecast.current_score,
      forecasts: forecast.forecasts,
      trend: forecast.trend,
      volatility: forecast.volatility,
      risk_alerts: riskAlerts,
      model: forecast.model,
    };
  }

  if (topicHasRows) {
    const dataPoints = topicData.data_points || 0;
    const dataMode = 'limited';
    const dataNote =
      dataPoints < 7
        ? `Based on ${dataPoints} day${dataPoints > 1 ? 's' : ''} of data. Forecast accuracy improves with more data.`
        : 'Limited topic-specific volume; forecast may be noisy.';
    return buildTopicForecastResponse(topicData, forecastDays, query, districtLabel, dataMode, dataNote);
  }

  return {
    success: true,
    data_mode: 'no_data',
    data_note: `No sentiment data available for "${query}" in ${districtLabel}. Data collection is ongoing.`,
    query,
    district: districtLabel,
    generated_at: new Date().toISOString(),
    data_points: 0,
    source_breakdown: { news: 0, youtube: 0, twitter: 0, instagram: 0, total: 0 },
    historical: [],
    current_score: 450,
    forecasts: [],
    trend: null,
    volatility: null,
    risk_alerts: [
      {
        type: 'no_data',
        severity: 'low',
        message: 'No data available yet for this topic',
        recommendation: 'Check back later as data is being collected',
      },
    ],
    model: null,
  };
}

export default {
  forecastSentiment,
  detectRiskSignals,
  isRetrievalSufficient,
  getHistoricalSentimentData,
  getAllSentimentData,
  generateForecastReport,
};
