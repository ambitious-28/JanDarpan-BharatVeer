/**
 * Hugging Face Sentiment Analysis Client
 *
 * Provides sentiment and emotion analysis using Hugging Face transformer models
 * Features: caching, batching, error handling, and fallback support
 */

import { HfInference } from '@huggingface/inference';
import crypto from 'crypto';

// Lazy-loaded HF client instance
let hfClient = null;

/**
 * Get Hugging Face client (lazy initialization)
 */
function getHfClient() {
  if (!hfClient) {
    if (!process.env.HUGGING_FACE_API_KEY || process.env.HUGGING_FACE_API_KEY === 'your_huggingface_api_key') {
      return null; // Return null instead of throwing error
    }
    hfClient = new HfInference(process.env.HUGGING_FACE_API_KEY);
  }
  return hfClient;
}

// In-memory cache for sentiment results (1 hour TTL)
const sentimentCache = new Map();
const CACHE_TTL = 3600000; // 1 hour in milliseconds

/**
 * Clean expired cache entries
 */
function cleanExpiredCache() {
  const now = Date.now();
  for (const [key, value] of sentimentCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      sentimentCache.delete(key);
    }
  }
}

// Clean cache every 10 minutes
setInterval(cleanExpiredCache, 600000);

/**
 * Generate cache key from text
 */
function getCacheKey(text, model) {
  const normalized = text.trim().toLowerCase();
  const hash = crypto.createHash('md5').update(normalized + model).digest('hex');
  return hash;
}

/**
 * Map model labels to standard format
 */
function mapSentimentLabel(label) {
  // cardiffnlp/twitter-roberta-base-sentiment-latest returns: LABEL_0, LABEL_1, LABEL_2
  const labelMap = {
    'LABEL_0': 'negative',
    'LABEL_1': 'neutral',
    'LABEL_2': 'positive',
    'negative': 'negative',
    'neutral': 'neutral',
    'positive': 'positive'
  };

  return labelMap[label] || 'neutral';
}

/**
 * Get sentiment analysis from Hugging Face
 *
 * @param {string} text - Text to analyze
 * @param {object} options - Options
 * @param {boolean} options.useCache - Whether to use cache (default: true)
 * @returns {Promise<object>} - { label, score, confidence }
 */
export async function getSentiment(text, options = {}) {
  const { useCache = true } = options;

  // Validate input
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return { label: 'neutral', score: 0.33, confidence: 0 };
  }

  const MODEL = 'cardiffnlp/twitter-roberta-base-sentiment-latest';

  try {
    // Check cache first
    if (useCache) {
      const cacheKey = getCacheKey(text, MODEL);
      const cached = sentimentCache.get(cacheKey);

      if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
        return cached.result;
      }
    }

    // Get Hugging Face client
    const hf = getHfClient();
    if (!hf) {
      throw new Error('HUGGING_FACE_API_KEY environment variable not set');
    }

    // Call Hugging Face API
    const result = await hf.textClassification({
      model: MODEL,
      inputs: text.substring(0, 512) // Limit to 512 chars for performance
    });

    // Parse result
    const topResult = result[0];
    const sentiment = {
      label: mapSentimentLabel(topResult.label),
      score: topResult.score,
      confidence: Math.round(topResult.score * 100),
      raw: result,
      model: MODEL
    };

    // Cache result
    if (useCache) {
      const cacheKey = getCacheKey(text, MODEL);
      sentimentCache.set(cacheKey, {
        result: sentiment,
        timestamp: Date.now()
      });
    }

    return sentiment;

  } catch (error) {
    console.error('Hugging Face sentiment analysis error:', error.message);

    // Return neutral on error (caller can fall back to keyword-based)
    return {
      label: 'neutral',
      score: 0.33,
      confidence: 0,
      error: error.message
    };
  }
}

/**
 * Get emotion analysis from Hugging Face
 *
 * @param {string} text - Text to analyze
 * @param {object} options - Options
 * @param {boolean} options.useCache - Whether to use cache (default: true)
 * @returns {Promise<object>} - { emotion, score, confidence, all_emotions }
 */
export async function getEmotion(text, options = {}) {
  const { useCache = true } = options;

  // Validate input
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return { emotion: 'neutral', score: 0, confidence: 0 };
  }

  const MODEL = 'j-hartmann/emotion-english-distilroberta-base';

  try {
    // Check cache first
    if (useCache) {
      const cacheKey = getCacheKey(text, MODEL);
      const cached = sentimentCache.get(cacheKey);

      if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
        return cached.result;
      }
    }

    // Get Hugging Face client
    const hf = getHfClient();
    if (!hf) {
      throw new Error('HUGGING_FACE_API_KEY environment variable not set');
    }

    // Call Hugging Face API
    const result = await hf.textClassification({
      model: MODEL,
      inputs: text.substring(0, 512)
    });

    // Parse result - returns array sorted by confidence
    const topEmotion = result[0];

    const emotionData = {
      emotion: topEmotion.label,
      score: topEmotion.score,
      confidence: Math.round(topEmotion.score * 100),
      all_emotions: result.map(e => ({ label: e.label, score: e.score })),
      model: MODEL
    };

    // Cache result
    if (useCache) {
      const cacheKey = getCacheKey(text, MODEL);
      sentimentCache.set(cacheKey, {
        result: emotionData,
        timestamp: Date.now()
      });
    }

    return emotionData;

  } catch (error) {
    console.error('Hugging Face emotion analysis error:', error.message);

    return {
      emotion: 'neutral',
      score: 0,
      confidence: 0,
      error: error.message
    };
  }
}

/**
 * Get multilingual sentiment (for Hindi/Hinglish content)
 *
 * @param {string} text - Text to analyze
 * @param {object} options - Options
 * @returns {Promise<object>} - { label, score, confidence }
 */
export async function getMultilingualSentiment(text, options = {}) {
  const { useCache = true } = options;

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return { label: 'neutral', score: 0.33, confidence: 0 };
  }

  const MODEL = 'lxyuan/distilbert-base-multilingual-cased-sentiments-student';

  try {
    // Check cache first
    if (useCache) {
      const cacheKey = getCacheKey(text, MODEL);
      const cached = sentimentCache.get(cacheKey);

      if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
        return cached.result;
      }
    }

    const hf = getHfClient();
    if (!hf) {
      throw new Error('HUGGING_FACE_API_KEY environment variable not set');
    }

    const result = await hf.textClassification({
      model: MODEL,
      inputs: text.substring(0, 512)
    });

    const topResult = result[0];
    const sentiment = {
      label: mapSentimentLabel(topResult.label),
      score: topResult.score,
      confidence: Math.round(topResult.score * 100),
      raw: result,
      model: MODEL
    };

    // Cache result
    if (useCache) {
      const cacheKey = getCacheKey(text, MODEL);
      sentimentCache.set(cacheKey, {
        result: sentiment,
        timestamp: Date.now()
      });
    }

    return sentiment;

  } catch (error) {
    console.error('Hugging Face multilingual sentiment error:', error.message);
    return {
      label: 'neutral',
      score: 0.33,
      confidence: 0,
      error: error.message
    };
  }
}

/**
 * Analyze text with both sentiment and emotion
 * Returns combined analysis
 *
 * @param {string} text - Text to analyze
 * @param {object} options - Options
 * @param {boolean} options.includeEmotion - Include emotion analysis (default: true)
 * @param {boolean} options.useMultilingual - Use multilingual model (default: false)
 * @returns {Promise<object>} - Combined sentiment and emotion data
 */
export async function analyzeText(text, options = {}) {
  const { includeEmotion = true, useMultilingual = false } = options;

  try {
    // Detect if text contains Hindi characters (Devanagari script)
    const hasHindi = /[\u0900-\u097F]/.test(text);

    // Use multilingual model if requested or Hindi detected
    const shouldUseMultilingual = useMultilingual || hasHindi;

    // Run sentiment analysis
    const sentimentPromise = shouldUseMultilingual
      ? getMultilingualSentiment(text)
      : getSentiment(text);

    // Run emotion analysis (only if includeEmotion is true)
    const emotionPromise = includeEmotion
      ? getEmotion(text)
      : Promise.resolve(null);

    // Wait for both to complete
    const [sentiment, emotion] = await Promise.all([sentimentPromise, emotionPromise]);

    // Combine results
    return {
      sentiment: sentiment.label,
      sentiment_confidence: sentiment.confidence,
      sentiment_score: sentiment.score,
      emotion: emotion?.emotion || null,
      emotion_confidence: emotion?.confidence || null,
      emotion_score: emotion?.score || null,
      all_emotions: emotion?.all_emotions || null,
      model_used: sentiment.model,
      is_multilingual: shouldUseMultilingual,
      cache_hit: !sentiment.error && !emotion?.error
    };

  } catch (error) {
    console.error('Text analysis error:', error.message);
    return {
      sentiment: 'neutral',
      sentiment_confidence: 0,
      sentiment_score: 0.33,
      emotion: null,
      emotion_confidence: null,
      error: error.message
    };
  }
}

/**
 * Batch analyze multiple texts
 * Processes texts sequentially to avoid rate limits
 *
 * @param {Array<string>} texts - Array of texts to analyze
 * @param {object} options - Options
 * @returns {Promise<Array>} - Array of analysis results
 */
export async function batchAnalyze(texts, options = {}) {
  const results = [];

  for (const text of texts) {
    const result = await analyzeText(text, options);
    results.push(result);

    // Small delay between requests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return results;
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  cleanExpiredCache();

  return {
    total_entries: sentimentCache.size,
    ttl_hours: CACHE_TTL / 3600000,
    memory_estimate_kb: Math.round((sentimentCache.size * 200) / 1024) // rough estimate
  };
}

/**
 * Clear sentiment cache
 */
export function clearCache() {
  sentimentCache.clear();
  return { cleared: true };
}

export default {
  getSentiment,
  getEmotion,
  getMultilingualSentiment,
  analyzeText,
  batchAnalyze,
  getCacheStats,
  clearCache
};
