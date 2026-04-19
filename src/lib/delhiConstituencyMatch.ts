import { DELHI_CONSTITUENCIES, type Constituency } from '../data/delhiConstituencies';

/** Normalize names for matching dataset labels (e.g. ECI) to app list names */
export function normalizeConstituencyKey(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s*\(sc\)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[.'"]/g, '')
    .trim();
}

/**
 * Best-effort match for search box in Delhi AC GeoJSON mode.
 * Prefer exact normalized name, then substring, then all query tokens contained in name.
 */
export function findConstituencyBySearchQuery(raw: string): Constituency | null {
  const q = normalizeConstituencyKey(raw);
  if (!q) {
    return null;
  }

  const list = DELHI_CONSTITUENCIES;

  const exact = list.find((c) => normalizeConstituencyKey(c.name) === q);
  if (exact) {
    return exact;
  }

  const loose = list.find((c) => {
    const n = normalizeConstituencyKey(c.name);
    return n.includes(q) || q.includes(n);
  });
  if (loose) {
    return loose;
  }

  const words = q.split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) {
    return null;
  }

  const hits = list.filter((c) => {
    const n = normalizeConstituencyKey(c.name);
    return words.every((w) => n.includes(w));
  });
  if (hits.length === 1) {
    return hits[0];
  }

  return null;
}
