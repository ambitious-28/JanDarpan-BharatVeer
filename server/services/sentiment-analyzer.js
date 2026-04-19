/**
 * Sentiment Analysis Service
 *
 * Analyzes text sentiment using Hugging Face transformer models
 * Fallback to keyword-based approach if HF API fails
 */

import { analyzeText } from './huggingface-client.js';

// Keyword-based fallback (kept for when HF API is unavailable)
const POSITIVE_KEYWORDS = [
  'good', 'great', 'excellent', 'best', 'amazing', 'wonderful', 'fantastic',
  'love', 'like', 'happy', 'pleased', 'satisfied', 'proud', 'success',
  'progress', 'development', 'improve', 'better', 'positive', 'support',
  'achcha', 'badiya', 'mast', 'sahi', 'theek', 'achhe', 'behtar'
];

const NEGATIVE_KEYWORDS = [
  'bad', 'worst', 'terrible', 'awful', 'poor', 'horrible', 'hate',
  'dislike', 'angry', 'frustrated', 'disappointed', 'failure', 'problem',
  'issue', 'crisis', 'corrupt', 'wrong', 'negative', 'oppose', 'against',
  'bura', 'ganda', 'galat', 'kharab', 'bekar'
];

const TOPIC_KEYWORDS = {
  unemployment: ['unemployment', 'jobs', 'employment', 'rozgar', 'naukri', 'job'],
  water: ['water', 'jal', 'pani', 'supply', 'drinking water', 'water crisis'],
  electricity: ['electricity', 'power', 'bijli', 'load shedding', 'outage', 'power cut'],
  healthcare: ['health', 'hospital', 'doctor', 'clinic', 'medical', 'treatment', 'healthcare'],
  education: ['education', 'school', 'college', 'university', 'shiksha', 'study', 'student'],
  transport: ['metro', 'bus', 'transport', 'road', 'traffic', 'travel', 'delhi metro'],
  housing: ['housing', 'flat', 'apartment', 'makaan', 'rent', 'property'],
  pollution: ['pollution', 'air quality', 'smoke', 'smog', 'environment', 'aqi'],
  safety: ['safety', 'crime', 'police', 'security', 'assault', 'theft'],
  development: ['development', 'infrastructure', 'construction', 'vikas', 'growth'],
  corruption: ['corruption', 'bribe', 'scam', 'scandal', 'ghoos', 'bhrashtachar']
};

/**
 * Analyze sentiment of text using Hugging Face transformer models
 * Falls back to keyword-based approach if HF API fails
 * Returns sentiment label, confidence, and extracted topics
 *
 * @param {string} text - Text to analyze
 * @returns {Object} - { label, confidence, details, topics }
 */
export async function analyzeSentiment(text) {
  if (!text || typeof text !== 'string') {
    return {
      label: 'neutral',
      confidence: 0,
      details: { error: 'Invalid text input' },
      topics: []
    };
  }

  const lowerText = text.toLowerCase();

  // Extract topics
  const topics = extractTopics(lowerText);

  // Extract entities (parties, politicians)
  const entities = extractEntities(lowerText);

  try {
    // Use Hugging Face for sentiment analysis
    const hfResult = await analyzeText(text, {
      includeEmotion: true, // Include emotion detection
      useMultilingual: false // Auto-detect if Hindi is present
    });

    // Check if HF analysis was successful (confidence > 0 means real result)
    if (hfResult && hfResult.sentiment && hfResult.sentiment_confidence > 0 && !hfResult.error) {
      return {
        label: hfResult.sentiment,
        confidence: hfResult.sentiment_confidence,
        details: {
          method: 'huggingface',
          model: hfResult.model_used,
          is_multilingual: hfResult.is_multilingual,
          sentiment_score: hfResult.sentiment_score,
          emotion: hfResult.emotion,
          emotion_confidence: hfResult.emotion_confidence,
          all_emotions: hfResult.all_emotions,
          entities
        },
        topics
      };
    }

    // Fall through to keyword-based if HF failed
    throw new Error('Hugging Face returned invalid result or API key not set');

  } catch (error) {
    // Fallback to keyword-based sentiment analysis
    console.log('Falling back to keyword-based sentiment:', error.message);
    return analyzeKeywordBasedSentiment(text, lowerText, topics, entities);
  }
}

/**
 * Keyword-based sentiment analysis (fallback)
 * Used when Hugging Face API is unavailable
 */
function analyzeKeywordBasedSentiment(text, lowerText, topics, entities) {
  // Count positive and negative keywords
  let positiveCount = 0;
  let negativeCount = 0;

  for (const keyword of POSITIVE_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      positiveCount++;
    }
  }

  for (const keyword of NEGATIVE_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      negativeCount++;
    }
  }

  // Calculate sentiment
  let sentiment = 'neutral';
  let confidence = 50;

  const totalKeywords = positiveCount + negativeCount;

  if (totalKeywords > 0) {
    const positiveRatio = positiveCount / totalKeywords;

    if (positiveRatio > 0.6) {
      sentiment = 'positive';
      confidence = Math.min(60 + (positiveRatio * 40), 95);
    } else if (positiveRatio < 0.4) {
      sentiment = 'negative';
      confidence = Math.min(60 + ((1 - positiveRatio) * 40), 95);
    } else {
      sentiment = 'neutral';
      confidence = 60;
    }
  }

  return {
    label: sentiment,
    confidence: Math.round(confidence),
    details: {
      positive_keywords: positiveCount,
      negative_keywords: negativeCount,
      method: 'keyword-based-fallback',
      entities
    },
    topics
  };
}

/**
 * Extract topics from text
 *
 * @param {string} text - Text to analyze (should be lowercase)
 * @returns {Array} - Array of topic strings
 */
function extractTopics(text) {
  const foundTopics = [];

  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        foundTopics.push(topic);
        break; // Only add topic once
      }
    }
  }

  return foundTopics;
}

/**
 * Extract political entities (parties, politicians) from text
 *
 * @param {string} text - Text to analyze (should be lowercase)
 * @returns {Object} - { parties, politicians, constituencies }
 */
function extractEntities(text) {
  const entities = {
    parties: [],
    politicians: [],
    constituencies: []
  };

  // Political parties
  const parties = [
    'aap', 'bjp', 'congress', 'inc',
    'aam aadmi party', 'bharatiya janata party', 'indian national congress'
  ];

  for (const party of parties) {
    if (text.includes(party)) {
      const partyName = party.toUpperCase().replace(/ /g, '_');
      if (!entities.parties.includes(partyName)) {
        entities.parties.push(partyName);
      }
    }
  }

  // Common politician names in Delhi
  const politicians = [
    'kejriwal', 'arvind kejriwal',
    'modi', 'narendra modi',
    'amit shah',
    'manish sisodia',
    'atishi',
    'saurabh bharadwaj'
  ];

  for (const politician of politicians) {
    if (text.includes(politician)) {
      const name = politician.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      if (!entities.politicians.includes(name)) {
        entities.politicians.push(name);
      }
    }
  }

  return entities;
}

/**
 * Batch analyze multiple texts
 *
 * @param {Array<string>} texts - Array of texts to analyze
 * @returns {Promise<Array>} - Array of sentiment results
 */
export async function analyzeSentimentBatch(texts) {
  const results = [];

  for (const text of texts) {
    results.push(await analyzeSentiment(text));
  }

  return results;
}

/**
 * Calculate aggregate sentiment from multiple analyses
 *
 * @param {Array<Object>} sentimentResults - Array of sentiment analysis results
 * @returns {Object} - { positive_pct, neutral_pct, negative_pct, total }
 */
export function aggregateSentiment(sentimentResults) {
  if (!sentimentResults || sentimentResults.length === 0) {
    return {
      positive_pct: 33.33,
      neutral_pct: 33.33,
      negative_pct: 33.34,
      total: 0
    };
  }

  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;

  for (const result of sentimentResults) {
    if (result.label === 'positive') positiveCount++;
    else if (result.label === 'negative') negativeCount++;
    else neutralCount++;
  }

  const total = sentimentResults.length;

  return {
    positive_pct: ((positiveCount / total) * 100).toFixed(2),
    neutral_pct: ((neutralCount / total) * 100).toFixed(2),
    negative_pct: ((negativeCount / total) * 100).toFixed(2),
    total
  };
}

/**
 * Calculate CIBIL-style sentiment score (0-900)
 * Formula: 900 * (positive% - negative%) / 200 + 450
 *
 * @param {number} positivePct - Positive percentage (0-100)
 * @param {number} negativePct - Negative percentage (0-100)
 * @returns {number} - Sentiment score (0-900)
 */
export function calculateSentimentScore(positivePct, negativePct) {
  const score = 900 * (positivePct - negativePct) / 200 + 450;
  return Math.round(Math.max(0, Math.min(900, score)));
}

export default {
  analyzeSentiment,
  analyzeSentimentBatch,
  aggregateSentiment,
  calculateSentimentScore
};
