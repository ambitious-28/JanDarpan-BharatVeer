/**
 * Approximate brand hues used in Indian electoral / media cartography (not official party assets).
 * BJP: saffron–orange; INC: tricolour green; AAP: blue; Others: neutral slate.
 */
export const PARTY_BRAND = {
  BJP: { fill: '#EA580C', stroke: '#C2410C', label: 'BJP' },
  AAP: { fill: '#2563EB', stroke: '#1D4ED8', label: 'AAP' },
  Congress: { fill: '#16A34A', stroke: '#15803D', label: 'INC' },
  Others: { fill: '#64748B', stroke: '#475569', label: 'Others' },
} as const;

export type PartyKey = keyof typeof PARTY_BRAND;

export function leadingPartyFromShares(shares: {
  BJP: number;
  AAP: number;
  Congress: number;
  Others: number;
}): PartyKey {
  const rows: [PartyKey, number][] = [
    ['BJP', shares.BJP],
    ['AAP', shares.AAP],
    ['Congress', shares.Congress],
    ['Others', shares.Others],
  ];
  rows.sort((a, b) => b[1] - a[1]);
  return rows[0][0];
}

/** Interpolate between green (low negative) and red (high negative) for sentiment fill. */
export function sentimentFillRgb(negativePct: number): { r: number; g: number; b: number } {
  const t = Math.min(1, Math.max(0, negativePct / 100));
  const r = Math.round(34 + (220 - 34) * t);
  const g = Math.round(197 + (38 - 197) * t);
  const b = Math.round(94 + (38 - 94) * t);
  return { r, g, b };
}

/** Complaint load → red intensity (0–1). */
export function complaintAlpha(activeComplaints: number, maxRef = 720): number {
  return Math.min(0.72, 0.12 + (activeComplaints / maxRef) * 0.55);
}
