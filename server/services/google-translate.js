/**
 * Google Translate API v2 wrapper.
 *
 * Uses the `googleapis` package already present in the project.
 * Translates an array of strings, chunking at Google's 128-segment limit.
 */

import { google } from 'googleapis';

// Lazy-initialized to allow dotenv to load first (ES module imports run before dotenv.config())
let translate = null;
let apiKeyChecked = false;

function getTranslateClient() {
  if (!apiKeyChecked) {
    apiKeyChecked = true;
    const API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY || process.env.GOOGLE_API_KEY;
    if (!API_KEY) {
      console.warn('⚠️  No GOOGLE_TRANSLATE_API_KEY or GOOGLE_API_KEY set — translations will fall back to English');
    } else {
      translate = google.translate({ version: 'v2', auth: API_KEY });
    }
  }
  return translate;
}

/**
 * Map BCP-47 locale codes used in the frontend to the ISO 639 codes
 * accepted by Google Translate v2.
 */
const LANG_CODE_MAP = {
  'en-IN': 'en',
  'hi-IN': 'hi',
  'ta-IN': 'ta',
  'te-IN': 'te',
  'kn-IN': 'kn',
  'ml-IN': 'ml',
  'bn-IN': 'bn',
  'gu-IN': 'gu',
  'mr-IN': 'mr',
  'or-IN': 'or',
  'pa-IN': 'pa',
  'as-IN': 'as',
  'ur-IN': 'ur',
  'ne-NP': 'ne',
  'sd-IN': 'sd',
  'ks-IN': 'ks',
  'sa-IN': 'sa',
  'doi-IN': 'doi',
  'mni-IN': 'mni-Mtei',
  'kok-IN': 'gom',
  'bho-IN': 'bho',
  'mai-IN': 'mai',
};

const CHUNK_SIZE = 128; // Google Translate v2 max segments per request

/**
 * Translate an array of English strings to the given target language.
 *
 * @param {string[]} texts   Source strings (English)
 * @param {string}   targetLang  BCP-47 code, e.g. "hi-IN"
 * @returns {Promise<string[]>}  Translated strings in the same order.
 *          On failure for any segment the original English text is returned.
 */
export async function translateTexts(texts, targetLang) {
  const client = getTranslateClient();
  if (!client || !texts.length) return [...texts];

  const googleLang = LANG_CODE_MAP[targetLang] || targetLang.split('-')[0];
  const results = new Array(texts.length);

  // Process in chunks of CHUNK_SIZE
  for (let i = 0; i < texts.length; i += CHUNK_SIZE) {
    const chunk = texts.slice(i, i + CHUNK_SIZE);

    try {
      const response = await client.translations.list({
        q: chunk,
        source: 'en',
        target: googleLang,
        format: 'text',
      });

      const translations = response.data?.data?.translations || [];
      for (let j = 0; j < chunk.length; j++) {
        results[i + j] = translations[j]?.translatedText || chunk[j];
      }
    } catch (err) {
      console.error(`[translate] Google API error for lang=${googleLang}:`, err.message);
      // Fallback: return original English for this chunk
      for (let j = 0; j < chunk.length; j++) {
        results[i + j] = chunk[j];
      }
    }
  }

  return results;
}
