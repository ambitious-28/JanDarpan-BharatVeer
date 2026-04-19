import { getConstituencyByAcNo } from './delhiConstituencies';
import {
  PARTY_BRAND,
  sentimentFillRgb,
} from './politicalMapPalette';

/** Disjoint mapping: each Delhi revenue district used once so AC styling is deterministic. */
export const HEATMAP_REGION_ID_TO_DELHI_DISTRICTS: Record<string, readonly string[]> = {
  'delhi-north': ['North Delhi'],
  'north-west-delhi': ['North West Delhi'],
  'west-delhi': ['West Delhi'],
  'central-delhi': ['Central Delhi'],
  'new-delhi': ['New Delhi'],
  'south-delhi': ['South Delhi'],
  'south-east-delhi': ['South East Delhi'],
  'south-west-delhi': ['South West Delhi'],
  'east-delhi': ['East Delhi'],
  'north-east-delhi': ['North East Delhi'],
  /** Outer belt in sample data — mapped to Shahdara for a distinct choropleth slice (demo). */
  'outer-delhi': ['Shahdara'],
};

export type HeatmapMode = 'constituency-booth' | 'sentiment' | 'party-preference';

export type HeatmapRegionPayload = {
  id: string;
  activeComplaints: number;
  negativeSentiment: number;
  partyPreference: {
    BJP: number;
    AAP: number;
    Congress: number;
    Others: number;
  };
};

function regionForAc(acNo: number, regions: HeatmapRegionPayload[]): HeatmapRegionPayload | undefined {
  const c = getConstituencyByAcNo(acNo);
  if (!c) {
    return undefined;
  }
  return regions.find((r) => HEATMAP_REGION_ID_TO_DELHI_DISTRICTS[r.id]?.includes(c.district));
}

export function heatmapRegionIdForAc(acNo: number, regions: HeatmapRegionPayload[]): string | undefined {
  return regionForAc(acNo, regions)?.id;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function seededUnit(acNo: number, salt: number): number {
  const n = Math.sin(acNo * 12.9898 + salt * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

function dominantPartyFromShares(shares: HeatmapRegionPayload['partyPreference']) {
  const rows: Array<keyof typeof PARTY_BRAND> = ['BJP', 'AAP', 'Congress', 'Others'];
  return rows.sort((a, b) => shares[b] - shares[a])[0];
}

function partyMargin(shares: HeatmapRegionPayload['partyPreference']): number {
  const sorted = [shares.BJP, shares.AAP, shares.Congress, shares.Others].sort((a, b) => b - a);
  return sorted[0] - sorted[1];
}

function normalize(value: number, min: number, max: number): number {
  if (max <= min) {
    return 0.5;
  }
  return (value - min) / (max - min);
}

function grievanceFillRgb(severity: number): { r: number; g: number; b: number } {
  const t = clamp(severity, 0, 1);
  const low = { r: 22, g: 163, b: 74 };
  const mid = { r: 245, g: 158, b: 11 };
  const high = { r: 220, g: 38, b: 38 };

  if (t <= 0.5) {
    const p = t / 0.5;
    return {
      r: Math.round(low.r + (mid.r - low.r) * p),
      g: Math.round(low.g + (mid.g - low.g) * p),
      b: Math.round(low.b + (mid.b - low.b) * p),
    };
  }

  const p = (t - 0.5) / 0.5;
  return {
    r: Math.round(mid.r + (high.r - mid.r) * p),
    g: Math.round(mid.g + (high.g - mid.g) * p),
    b: Math.round(mid.b + (high.b - mid.b) * p),
  };
}

export function heatmapDataStyle(options: {
  acNo: number;
  mode: HeatmapMode;
  regions: HeatmapRegionPayload[];
  heatmapSelectedRegionId: string | null | undefined;
  mapSelectedAcId: number | null;
}): google.maps.Data.StyleOptions {
  const { acNo, mode, regions, mapSelectedAcId } = options;
  const constituency = getConstituencyByAcNo(acNo);
  const region = regionForAc(acNo, regions);
  const acSelected = mapSelectedAcId != null && acNo === mapSelectedAcId;
  const complaintValues = regions.map((r) => r.activeComplaints);
  const minComplaints = complaintValues.length ? Math.min(...complaintValues) : 0;
  const maxComplaints = complaintValues.length ? Math.max(...complaintValues) : 1;

  const baseStroke = {
    strokeOpacity: 0.88,
    strokeWeight: acSelected ? 2.75 : 1.05,
    clickable: true,
  };

  if (!region) {
    return {
      ...baseStroke,
      fillColor: '#cbd5e1',
      fillOpacity: 0.06,
      strokeColor: '#94a3b8',
    };
  }

  if (mode === 'party-preference') {
    const lead = constituency?.party ?? dominantPartyFromShares(region.partyPreference);
    const brand = PARTY_BRAND[lead];
    const margin = clamp(partyMargin(region.partyPreference) + Math.round((seededUnit(acNo, 41) - 0.5) * 8), 3, 26);
    const fillOpacity = 0.26 + (margin / 26) * 0.34;
    return {
      ...baseStroke,
      fillColor: brand.fill,
      fillOpacity,
      strokeColor: acSelected ? '#0f172a' : brand.stroke,
    };
  }

  if (mode === 'sentiment') {
    const baseNegative =
      constituency?.sentimentScore != null ? 100 - constituency.sentimentScore : region.negativeSentiment;
    const negativeScore = clamp(Math.round(baseNegative + (seededUnit(acNo, 13) - 0.5) * 24), 12, 88);
    const { r, g, b } = sentimentFillRgb(negativeScore);
    const fillOpacity = 0.24 + (negativeScore / 100) * 0.34;
    return {
      ...baseStroke,
      fillColor: `rgb(${r},${g},${b})`,
      fillOpacity,
      strokeColor: acSelected ? '#0f172a' : `rgb(${Math.max(0, r - 34)},${Math.max(0, g - 34)},${Math.max(0, b - 34)})`,
    };
  }

  const baseSeverity = normalize(region.activeComplaints, minComplaints, maxComplaints);
  const severity = clamp(baseSeverity + (seededUnit(acNo, 73) - 0.5) * 0.36, 0, 1);
  const { r, g, b } = grievanceFillRgb(severity);
  return {
    ...baseStroke,
    fillColor: `rgb(${r},${g},${b})`,
    fillOpacity: 0.24 + severity * 0.36,
    strokeColor: acSelected ? '#0f172a' : `rgb(${Math.max(0, r - 48)},${Math.max(0, g - 48)},${Math.max(0, b - 48)})`,
  };
}
