/**
 * Gemini AI Insights Service
 * Generates intelligent political sentiment analysis using Google's Gemini API
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

/**
 * Generate AI insight for sentiment analysis
 * @param {Object} data - Sentiment analysis data
 * @returns {Promise<Object>} - AI generated insight
 */
export async function generateAIInsight(data) {
  const {
    query,
    totalMatches,
    sentimentBreakdown,
    sentimentBefore,
    sentimentAfter,
    dominantEmotion,
    emotions,
    sampleContent,
    sourceBreakdown
  } = data;

  // If no API key, return template-based insight
  if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
    return generateTemplateInsight(data);
  }

  try {
    const prompt = buildPrompt(data);

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 500,
        },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
        ]
      })
    });

    if (!response.ok) {
      console.error('Gemini API error:', response.status, response.statusText);
      return generateTemplateInsight(data);
    }

    const result = await response.json();

    if (result.candidates && result.candidates[0]?.content?.parts?.[0]?.text) {
      const aiText = result.candidates[0].content.parts[0].text.trim();

      // Parse the response (expecting JSON format)
      try {
        // Try to extract JSON from the response
        const jsonMatch = aiText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            text: parsed.insight || parsed.analysis || aiText,
            keyTakeaways: parsed.keyTakeaways || [],
            recommendations: parsed.recommendations || [],
            riskLevel: parsed.riskLevel || calculateRiskLevel(sentimentBreakdown),
            expectedRecovery: parsed.expectedRecovery || calculateRecovery(sentimentBreakdown),
            confidence: parsed.confidence || calculateConfidence(totalMatches)
          };
        }
      } catch (parseError) {
        // If not JSON, use the text directly
      }

      return {
        text: aiText,
        keyTakeaways: [],
        recommendations: [],
        riskLevel: calculateRiskLevel(sentimentBreakdown),
        expectedRecovery: calculateRecovery(sentimentBreakdown),
        confidence: calculateConfidence(totalMatches)
      };
    }

    return generateTemplateInsight(data);
  } catch (error) {
    console.error('Error generating Gemini insight:', error);
    return generateTemplateInsight(data);
  }
}

/**
 * Build the prompt for Gemini
 */
function buildPrompt(data) {
  const {
    query,
    totalMatches,
    sentimentBreakdown,
    sentimentBefore,
    sentimentAfter,
    dominantEmotion,
    emotions,
    sampleContent,
    sourceBreakdown
  } = data;

  // Calculate sentiment shift
  const positiveShift = (sentimentAfter?.positive || 0) - (sentimentBefore?.positive || 0);
  const negativeShift = (sentimentAfter?.negative || 0) - (sentimentBefore?.negative || 0);

  // Get sample quotes
  const quotes = (sampleContent || []).slice(0, 5).map(c =>
    `- "${c.text?.substring(0, 150) || 'N/A'}" (${c.sentiment || 'neutral'})`
  ).join('\n');

  // Get emotion breakdown
  const emotionList = (emotions || []).slice(0, 4).map(e =>
    `${e.emotion}: ${e.percentage}%`
  ).join(', ');

  return `You are a political sentiment analyst for Delhi, India. Analyze this data and provide strategic insights.

TOPIC: "${query}"
DATA SUMMARY:
- Total mentions analyzed: ${totalMatches}
- Sources: ${sourceBreakdown?.news || 0} news articles, ${sourceBreakdown?.youtube || 0} YouTube comments
- Current sentiment: ${sentimentBreakdown?.positive || 0}% positive, ${sentimentBreakdown?.neutral || 0}% neutral, ${sentimentBreakdown?.negative || 0}% negative
- Sentiment trend: Positive ${positiveShift >= 0 ? '+' : ''}${positiveShift}%, Negative ${negativeShift >= 0 ? '+' : ''}${negativeShift}%
- Dominant emotion: ${dominantEmotion || 'neutral'}
- Emotion breakdown: ${emotionList || 'N/A'}

SAMPLE PUBLIC REACTIONS:
${quotes || 'No samples available'}

Generate a concise political intelligence report (3-4 sentences) that:
1. Summarizes the public sentiment and key concerns
2. Identifies the main drivers of sentiment (positive or negative)
3. Provides ONE actionable recommendation for political communication strategy
4. Notes any emerging narratives or risks

Response format (JSON):
{
  "insight": "Your 3-4 sentence analysis here",
  "keyTakeaways": ["Key point 1", "Key point 2", "Key point 3"],
  "recommendations": ["Strategic recommendation"],
  "riskLevel": "low|medium|high",
  "expectedRecovery": 5-15,
  "confidence": 60-95
}`;
}

/**
 * Generate template-based insight (fallback)
 */
function generateTemplateInsight(data) {
  const {
    query,
    totalMatches,
    sentimentBreakdown,
    sentimentBefore,
    sentimentAfter,
    dominantEmotion,
    sourceBreakdown
  } = data;

  const positive = sentimentBreakdown?.positive || 0;
  const negative = sentimentBreakdown?.negative || 0;
  const neutral = sentimentBreakdown?.neutral || 0;

  // Determine overall sentiment
  let sentimentTrend;
  if (positive > 50) sentimentTrend = 'strongly positive';
  else if (positive > negative + 10) sentimentTrend = 'moderately positive';
  else if (negative > 50) sentimentTrend = 'strongly negative';
  else if (negative > positive + 10) sentimentTrend = 'concerning negative';
  else sentimentTrend = 'mixed';

  // Calculate shift
  const positiveShift = (sentimentAfter?.positive || 0) - (sentimentBefore?.positive || 0);
  const trendDirection = positiveShift > 5 ? 'improving' : positiveShift < -5 ? 'declining' : 'stable';

  // Build insight text
  const insight = `Analysis of "${query}" across ${totalMatches} mentions shows ${sentimentTrend} sentiment trends. ` +
    `The dominant emotion is ${dominantEmotion || 'neutral'}, indicating ${getEmotionContext(dominantEmotion)}. ` +
    `Sentiment is ${trendDirection} compared to the earlier period. ` +
    `${getRecommendation(sentimentTrend, dominantEmotion)}`;

  return {
    text: insight,
    keyTakeaways: [
      `${positive}% positive sentiment detected`,
      `Dominant emotion: ${dominantEmotion || 'neutral'}`,
      `${sourceBreakdown?.news || 0} news + ${sourceBreakdown?.youtube || 0} social mentions`
    ],
    recommendations: [getRecommendation(sentimentTrend, dominantEmotion)],
    riskLevel: calculateRiskLevel(sentimentBreakdown),
    expectedRecovery: calculateRecovery(sentimentBreakdown),
    confidence: calculateConfidence(totalMatches)
  };
}

function getEmotionContext(emotion) {
  const contexts = {
    'anger': 'significant public frustration that requires immediate attention',
    'joy': 'positive public reception and satisfaction',
    'fear': 'uncertainty and anxiety in public discourse',
    'sadness': 'disappointment and disillusionment among constituents',
    'surprise': 'unexpected reactions to recent developments',
    'disgust': 'strong disapproval requiring damage control',
    'neutral': 'measured and objective discussion'
  };
  return contexts[emotion?.toLowerCase()] || 'measured and objective discussion';
}

function getRecommendation(sentimentTrend, emotion) {
  if (sentimentTrend.includes('negative')) {
    return 'Recommend deploying targeted communication to address concerns and counter negative narratives within 24-48 hours.';
  } else if (sentimentTrend.includes('positive')) {
    return 'Recommend amplifying positive messaging and leveraging this momentum for upcoming initiatives.';
  } else {
    return 'Recommend monitoring closely and preparing responsive communication strategies.';
  }
}

function calculateRiskLevel(breakdown) {
  const negative = breakdown?.negative || 0;
  if (negative > 50) return 'high';
  if (negative > 30) return 'medium';
  return 'low';
}

function calculateRecovery(breakdown) {
  const negative = breakdown?.negative || 0;
  const positive = breakdown?.positive || 0;
  if (negative > positive + 20) return Math.min(15, Math.round((negative - positive) / 3));
  if (positive > negative) return Math.max(3, 10 - Math.round((positive - negative) / 5));
  return 7;
}

function calculateConfidence(totalMatches) {
  if (totalMatches > 100) return 90;
  if (totalMatches > 50) return 80;
  if (totalMatches > 20) return 70;
  if (totalMatches > 10) return 65;
  return 55 + Math.min(10, totalMatches);
}

export default { generateAIInsight };
