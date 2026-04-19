/**
 * Translation API Route
 *
 * POST /api/translate
 * Body: { texts: string[], targetLang: string }
 * Returns: { translations: Record<string, string>, lang, cached, translated }
 */

import express from 'express';
import { getCachedTranslations, storeBulkTranslations } from '../services/translation-cache.js';
import { translateTexts } from '../services/google-translate.js';

const router = express.Router();

const ALLOWED_LANGUAGES = new Set([
  'en-IN', 'hi-IN', 'ta-IN', 'te-IN', 'kn-IN', 'ml-IN',
  'bn-IN', 'gu-IN', 'mr-IN', 'or-IN', 'pa-IN', 'as-IN',
  'ur-IN', 'ne-NP', 'sd-IN', 'ks-IN', 'sa-IN', 'doi-IN',
  'mni-IN', 'kok-IN', 'bho-IN', 'mai-IN',
]);

const MAX_TEXTS = 500;

router.post('/', async (req, res) => {
  try {
    const { texts, targetLang } = req.body;

    // Validate
    if (!Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({ error: 'texts must be a non-empty array' });
    }
    if (texts.length > MAX_TEXTS) {
      return res.status(400).json({ error: `Maximum ${MAX_TEXTS} texts per request` });
    }
    if (!targetLang || !ALLOWED_LANGUAGES.has(targetLang)) {
      return res.status(400).json({ error: `Invalid targetLang: ${targetLang}` });
    }

    // English — no translation needed
    if (targetLang === 'en-IN') {
      const translations = {};
      for (const t of texts) translations[t] = t;
      return res.json({ translations, lang: targetLang, cached: texts.length, translated: 0 });
    }

    // Deduplicate input texts
    const uniqueTexts = [...new Set(texts)];

    // Check cache — treat entries where translated === source as stale (failed fallback)
    const cached = getCachedTranslations(uniqueTexts, targetLang);
    const uncached = uniqueTexts.filter((t) => {
      if (!cached.has(t)) return true;
      // If cached translation is identical to source, it was likely a fallback — retry
      if (cached.get(t) === t) { cached.delete(t); return true; }
      return false;
    });

    let newlyTranslated = 0;

    if (uncached.length > 0) {
      const translated = await translateTexts(uncached, targetLang);

      const entries = [];
      for (let i = 0; i < uncached.length; i++) {
        const translatedText = translated[i] || uncached[i];
        cached.set(uncached[i], translatedText);
        entries.push({
          sourceText: uncached[i],
          targetLang,
          translatedText,
        });
      }

      // Store in SQLite cache
      try {
        storeBulkTranslations(entries);
      } catch (err) {
        console.error('[translate] Cache write error:', err.message);
      }

      newlyTranslated = uncached.length;
    }

    // Build response map for ALL requested texts (including duplicates)
    const translations = {};
    for (const t of texts) {
      translations[t] = cached.get(t) || t;
    }

    res.json({
      translations,
      lang: targetLang,
      cached: uniqueTexts.length - newlyTranslated,
      translated: newlyTranslated,
    });
  } catch (err) {
    console.error('[translate] Unhandled error:', err);
    res.status(500).json({ error: 'Translation service error' });
  }
});

export default router;
