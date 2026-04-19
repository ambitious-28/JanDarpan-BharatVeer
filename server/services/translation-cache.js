/**
 * Translation Cache — SQLite-backed cache for Google Translate results.
 *
 * On first import the DB file (server/translations.db) is created if absent.
 * All public helpers are synchronous (better-sqlite3 is sync by design).
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'translations.db');

const db = new Database(DB_PATH);

// WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS translations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_text TEXT NOT NULL,
    target_lang TEXT NOT NULL,
    translated_text TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(source_text, target_lang)
  );
  CREATE INDEX IF NOT EXISTS idx_translations_lookup
    ON translations(source_text, target_lang);
`);

console.log('✅ Translation cache ready (SQLite)');

// ---------------------------------------------------------------------------
// Prepared statements (created once, reused for performance)
// ---------------------------------------------------------------------------

const stmtGet = db.prepare(
  'SELECT source_text, translated_text FROM translations WHERE source_text = ? AND target_lang = ?'
);

const stmtInsert = db.prepare(
  'INSERT OR REPLACE INTO translations (source_text, target_lang, translated_text) VALUES (?, ?, ?)'
);

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Look up cached translations for an array of source texts.
 * @param {string[]} texts
 * @param {string} targetLang  e.g. "hi-IN"
 * @returns {Map<string, string>}  source → translated (only cache hits)
 */
export function getCachedTranslations(texts, targetLang) {
  const result = new Map();
  for (const text of texts) {
    const row = stmtGet.get(text, targetLang);
    if (row) {
      result.set(row.source_text, row.translated_text);
    }
  }
  return result;
}

/**
 * Store many translations at once inside a single transaction.
 * @param {{ sourceText: string, targetLang: string, translatedText: string }[]} entries
 */
export function storeBulkTranslations(entries) {
  const insert = db.transaction((rows) => {
    for (const { sourceText, targetLang, translatedText } of rows) {
      stmtInsert.run(sourceText, targetLang, translatedText);
    }
  });
  insert(entries);
}
