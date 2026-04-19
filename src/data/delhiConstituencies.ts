export type ConstituencyParty = 'BJP' | 'AAP';

export interface Constituency {
  id: number;
  name: string;
  district: string;
  mla: string;
  party: ConstituencyParty;
  reserved: boolean;
  voters: number;
  /** 0–100 net mood index; `null` when no data (e.g. API not wired). */
  sentimentScore: number | null;
}

/**
 * Deterministic demo sentiment (not from polls or social APIs). Mixes AC no., district string, and a small party tilt.
 * Swap for `null` + API fill when you connect a real source.
 */
export function computeDemoSentimentIndex(acId: number, district: string, party: ConstituencyParty): number {
  let h = 0;
  for (let i = 0; i < district.length; i += 1) {
    h = (h + district.charCodeAt(i) * (i + 1)) % 220;
  }
  const base = 36 + ((acId * 47 + h) % 48);
  const tilt = party === 'BJP' ? 4 : 2;
  return Math.min(88, Math.max(34, base + tilt));
}

/** Human-readable band for demo scores (UI only). */
export function describeDemoSentimentBand(score: number): string {
  if (score >= 74) {
    return 'Elevated positive tone';
  }
  if (score >= 62) {
    return 'Moderately favourable';
  }
  if (score >= 51) {
    return 'Balanced / mixed';
  }
  if (score >= 43) {
    return 'Soft negative skew';
  }
  return 'Higher concern in synthetic feed';
}

/** Synthetic “mention volume” for dashboard demos (not real counts). */
export function computeDemoMentionVolume(acId: number, voters: number): number {
  const k = 0.018 + (acId % 9) * 0.0022;
  return Math.round(Math.min(voters * k, 18500));
}

/**
 * Delhi Assembly Feb 2025 — MLA names & parties aligned to published constituency results
 * (Wikipedia “Results by constituency”, sourced from ECI). Always confirm on results.eci.gov.in for legal use.
 */
export const DELHI_ASSEMBLY_META = {
  election: 'February 2025',
  chiefMinister: "Hon'ble Rekha Gupta",
  chiefMinisterParty: 'BJP' as const,
  rulingSeats: { bjp: 48, aap: 22, total: 70 },
  sourceNote: 'ECI Delhi Assembly Election Feb 2025 (constituency winners cross-checked via Wikipedia results table).',
} as const;

const DELHI_CONSTITUENCIES_BASE = [
  { id: 1, name: 'Narela', district: 'North Delhi', mla: 'Raj Karan Khatri', party: 'BJP', reserved: false, voters: 180000 },
  { id: 4, name: 'Adarsh Nagar', district: 'North Delhi', mla: 'Raj Kumar Bhatia', party: 'BJP', reserved: false, voters: 162000 },
  { id: 5, name: 'Badli', district: 'North Delhi', mla: 'Ahir Deepak Chaudhary', party: 'BJP', reserved: false, voters: 175000 },
  { id: 7, name: 'Bawana', district: 'North Delhi', mla: 'Ravinder Indraj Singh', party: 'BJP', reserved: true, voters: 191000 },
  { id: 13, name: 'Rohini', district: 'North Delhi', mla: 'Vijendra Gupta', party: 'BJP', reserved: false, voters: 210000 },
  { id: 15, name: 'Shakur Basti', district: 'North Delhi', mla: 'Karnail Singh', party: 'BJP', reserved: false, voters: 148000 },
  { id: 17, name: 'Wazirpur', district: 'North Delhi', mla: 'Poonam Sharma', party: 'BJP', reserved: false, voters: 155000 },
  { id: 18, name: 'Model Town', district: 'North Delhi', mla: 'Ashok Goel', party: 'BJP', reserved: false, voters: 167000 },

  { id: 6, name: 'Rithala', district: 'North West Delhi', mla: 'Kulwant Rana', party: 'BJP', reserved: false, voters: 158000 },
  { id: 8, name: 'Mundka', district: 'North West Delhi', mla: 'Gajender Drall', party: 'BJP', reserved: false, voters: 172000 },
  { id: 9, name: 'Kirari', district: 'North West Delhi', mla: 'Anil Jha Vats', party: 'AAP', reserved: false, voters: 195000 },
  { id: 10, name: 'Sultan Pur Majra', district: 'North West Delhi', mla: 'Mukesh Kumar Ahlawat', party: 'AAP', reserved: true, voters: 153000 },
  { id: 12, name: 'Mangol Puri', district: 'North West Delhi', mla: 'Raj Kumar Chauhan', party: 'BJP', reserved: true, voters: 213000 },
  { id: 14, name: 'Shalimar Bagh', district: 'North West Delhi', mla: 'Rekha Gupta', party: 'BJP', reserved: false, voters: 189000 },
  { id: 16, name: 'Tri Nagar', district: 'North West Delhi', mla: 'Tilak Ram Gupta', party: 'BJP', reserved: false, voters: 143000 },

  { id: 11, name: 'Nangloi Jat', district: 'West Delhi', mla: 'Manoj Kumar Shokeen', party: 'BJP', reserved: false, voters: 182000 },
  { id: 25, name: 'Moti Nagar', district: 'West Delhi', mla: 'Harish Khurana', party: 'BJP', reserved: false, voters: 149000 },
  { id: 26, name: 'Madipur', district: 'West Delhi', mla: 'Kailash Gangwal', party: 'BJP', reserved: true, voters: 138000 },
  { id: 27, name: 'Rajouri Garden', district: 'West Delhi', mla: 'Manjinder Singh Sirsa', party: 'BJP', reserved: false, voters: 161000 },
  { id: 28, name: 'Hari Nagar', district: 'West Delhi', mla: 'Shyam Sharma', party: 'BJP', reserved: false, voters: 155000 },
  { id: 29, name: 'Tilak Nagar', district: 'West Delhi', mla: 'Jarnail Singh', party: 'AAP', reserved: false, voters: 170000 },
  { id: 30, name: 'Janakpuri', district: 'West Delhi', mla: 'Ashish Sood', party: 'BJP', reserved: false, voters: 183000 },

  { id: 31, name: 'Vikaspuri', district: 'South West Delhi', mla: 'Pankaj Kumar Singh', party: 'BJP', reserved: false, voters: 176000 },
  { id: 32, name: 'Uttam Nagar', district: 'South West Delhi', mla: 'Pawan Sharma', party: 'BJP', reserved: false, voters: 205000 },
  { id: 33, name: 'Dwarka', district: 'South West Delhi', mla: 'Pradyuman Rajput', party: 'BJP', reserved: false, voters: 198000 },
  { id: 34, name: 'Matiala', district: 'South West Delhi', mla: 'Sandeep Sehrawat', party: 'AAP', reserved: false, voters: 214000 },
  { id: 35, name: 'Najafgarh', district: 'South West Delhi', mla: 'Neelam Pahalwan', party: 'BJP', reserved: false, voters: 167000 },
  { id: 36, name: 'Bijwasan', district: 'South West Delhi', mla: 'Kailash Gahlot', party: 'BJP', reserved: false, voters: 152000 },
  { id: 37, name: 'Palam', district: 'South West Delhi', mla: 'Kuldeep Solanki', party: 'BJP', reserved: false, voters: 179000 },

  { id: 2, name: 'Burari', district: 'Central Delhi', mla: 'Sanjeev Jha', party: 'AAP', reserved: false, voters: 203000 },
  { id: 3, name: 'Timarpur', district: 'Central Delhi', mla: 'Surya Prakash Khatri', party: 'BJP', reserved: false, voters: 156000 },
  { id: 19, name: 'Sadar Bazar', district: 'Central Delhi', mla: 'Som Dutt', party: 'AAP', reserved: false, voters: 131000 },
  { id: 20, name: 'Chandni Chowk', district: 'Central Delhi', mla: 'Punardeep Singh Sawhney', party: 'AAP', reserved: false, voters: 124000 },
  { id: 21, name: 'Matia Mahal', district: 'Central Delhi', mla: 'Aaley Mohammad Iqbal', party: 'AAP', reserved: false, voters: 139000 },
  { id: 22, name: 'Ballimaran', district: 'Central Delhi', mla: 'Imran Hussain', party: 'AAP', reserved: false, voters: 127000 },
  { id: 23, name: 'Karol Bagh', district: 'Central Delhi', mla: 'Vishesh Ravi', party: 'AAP', reserved: true, voters: 142000 },

  { id: 24, name: 'Patel Nagar', district: 'New Delhi', mla: 'Pravesh Ratn', party: 'AAP', reserved: true, voters: 148000 },
  { id: 38, name: 'Delhi Cantonment', district: 'New Delhi', mla: 'Virender Singh Kadian', party: 'AAP', reserved: false, voters: 88000 },
  { id: 39, name: 'Rajinder Nagar', district: 'New Delhi', mla: 'Umang Bajaj', party: 'BJP', reserved: false, voters: 137000 },
  { id: 40, name: 'New Delhi', district: 'New Delhi', mla: 'Parvesh Verma', party: 'BJP', reserved: false, voters: 119000 },
  { id: 44, name: 'R.K. Puram', district: 'New Delhi', mla: 'Anil Kumar Sharma', party: 'BJP', reserved: false, voters: 153000 },
  { id: 50, name: 'Greater Kailash', district: 'New Delhi', mla: 'Shikha Roy', party: 'BJP', reserved: false, voters: 168000 },

  { id: 43, name: 'Malviya Nagar', district: 'South Delhi', mla: 'Satish Upadhyay', party: 'BJP', reserved: false, voters: 175000 },
  { id: 45, name: 'Mehrauli', district: 'South Delhi', mla: 'Gajender Singh Yadav', party: 'BJP', reserved: false, voters: 161000 },
  { id: 46, name: 'Chhatarpur', district: 'South Delhi', mla: 'Kartar Singh Tanwar', party: 'BJP', reserved: false, voters: 183000 },
  { id: 47, name: 'Deoli', district: 'South Delhi', mla: 'Prem Chauhan', party: 'AAP', reserved: true, voters: 152000 },
  { id: 48, name: 'Ambedkar Nagar', district: 'South Delhi', mla: 'Ajay Dutt', party: 'AAP', reserved: true, voters: 169000 },

  { id: 41, name: 'Jangpura', district: 'South East Delhi', mla: 'Tarvinder Singh Marwah', party: 'BJP', reserved: false, voters: 144000 },
  { id: 42, name: 'Kasturba Nagar', district: 'South East Delhi', mla: 'Neeraj Basoya', party: 'BJP', reserved: false, voters: 136000 },
  { id: 49, name: 'Sangam Vihar', district: 'South East Delhi', mla: 'Chandan Kumar Choudhary', party: 'BJP', reserved: false, voters: 221000 },
  { id: 51, name: 'Kalkaji', district: 'South East Delhi', mla: 'Atishi Marlena', party: 'AAP', reserved: false, voters: 178000 },
  { id: 52, name: 'Tughlakabad', district: 'South East Delhi', mla: 'Sahi Ram', party: 'AAP', reserved: false, voters: 165000 },
  { id: 53, name: 'Badarpur', district: 'South East Delhi', mla: 'Ram Singh Netaji', party: 'AAP', reserved: false, voters: 192000 },
  { id: 54, name: 'Okhla', district: 'South East Delhi', mla: 'Amanatullah Khan', party: 'AAP', reserved: false, voters: 187000 },

  { id: 55, name: 'Trilokpuri', district: 'East Delhi', mla: 'Ravi Kant Ujjain', party: 'BJP', reserved: true, voters: 158000 },
  { id: 56, name: 'Kondli', district: 'East Delhi', mla: 'Kuldeep Kumar', party: 'AAP', reserved: true, voters: 163000 },
  { id: 57, name: 'Patparganj', district: 'East Delhi', mla: 'Ravinder Singh Negi', party: 'BJP', reserved: false, voters: 197000 },
  { id: 58, name: 'Laxmi Nagar', district: 'East Delhi', mla: 'Abhay Verma', party: 'BJP', reserved: false, voters: 182000 },
  { id: 60, name: 'Krishna Nagar', district: 'East Delhi', mla: 'Anil Goyal', party: 'BJP', reserved: false, voters: 174000 },
  { id: 61, name: 'Gandhi Nagar', district: 'East Delhi', mla: 'Arvinder Singh Lovely', party: 'BJP', reserved: false, voters: 149000 },

  { id: 59, name: 'Vishwas Nagar', district: 'Shahdara', mla: 'Om Prakash Sharma', party: 'BJP', reserved: false, voters: 166000 },
  { id: 62, name: 'Shahdara', district: 'Shahdara', mla: 'Sanjay Goyal', party: 'BJP', reserved: false, voters: 154000 },
  { id: 63, name: 'Seemapuri', district: 'Shahdara', mla: 'Veer Singh Dhingan', party: 'AAP', reserved: true, voters: 171000 },
  { id: 64, name: 'Rohtas Nagar', district: 'Shahdara', mla: 'Jitender Mahajan', party: 'BJP', reserved: false, voters: 143000 },
  { id: 67, name: 'Babarpur', district: 'Shahdara', mla: 'Gopal Rai', party: 'AAP', reserved: false, voters: 188000 },

  { id: 65, name: 'Seelampur', district: 'North East Delhi', mla: 'Chaudhary Zubair Ahmad', party: 'AAP', reserved: false, voters: 194000 },
  { id: 66, name: 'Ghonda', district: 'North East Delhi', mla: 'Ajay Mahawar', party: 'BJP', reserved: false, voters: 178000 },
  { id: 68, name: 'Gokalpur', district: 'North East Delhi', mla: 'Surendra Kumar', party: 'AAP', reserved: true, voters: 169000 },
  { id: 69, name: 'Mustafabad', district: 'North East Delhi', mla: 'Mohan Singh Bisht', party: 'BJP', reserved: false, voters: 201000 },
  { id: 70, name: 'Karawal Nagar', district: 'North East Delhi', mla: 'Kapil Mishra', party: 'BJP', reserved: false, voters: 213000 },
] as const;

export const DELHI_CONSTITUENCIES: Constituency[] = DELHI_CONSTITUENCIES_BASE.map((item) => ({
  ...item,
  sentimentScore: computeDemoSentimentIndex(item.id, item.district, item.party),
}));

const BY_AC_ID = new Map(DELHI_CONSTITUENCIES.map((c) => [c.id, c]));

export function getConstituencyByAcNo(acNo: number): Constituency | undefined {
  return BY_AC_ID.get(acNo);
}

export const DISTRICT_ORDER = [
  'North Delhi',
  'North West Delhi',
  'West Delhi',
  'South West Delhi',
  'Central Delhi',
  'New Delhi',
  'South Delhi',
  'South East Delhi',
  'East Delhi',
  'Shahdara',
  'North East Delhi',
] as const;

export const ZONE_MAP = {
  'North Delhi': [
    'Narela', 'Burari', 'Timarpur', 'Adarsh Nagar', 'Badli',
    'Rithala', 'Bawana', 'Mundka', 'Kirari', 'Sultan Pur Majra',
    'Nangloi Jat', 'Mangol Puri', 'Rohini', 'Shalimar Bagh',
    'Shakur Basti', 'Tri Nagar', 'Wazirpur', 'Model Town',
  ],
  'South Delhi': [
    'Malviya Nagar', 'Mehrauli', 'Chhatarpur', 'Deoli',
    'Ambedkar Nagar', 'Sangam Vihar', 'Kalkaji', 'Tughlakabad',
    'Badarpur', 'Okhla', 'Jangpura', 'Kasturba Nagar',
  ],
  'East Delhi': [
    'Trilokpuri', 'Kondli', 'Patparganj', 'Laxmi Nagar',
    'Krishna Nagar', 'Gandhi Nagar', 'Vishwas Nagar', 'Shahdara',
    'Seemapuri', 'Rohtas Nagar', 'Babarpur', 'Gokalpur',
    'Mustafabad', 'Karawal Nagar', 'Seelampur', 'Ghonda',
  ],
  'West Delhi': [
    'Moti Nagar', 'Madipur', 'Rajouri Garden', 'Hari Nagar',
    'Tilak Nagar', 'Janakpuri', 'Vikaspuri', 'Uttam Nagar',
    'Dwarka', 'Matiala', 'Najafgarh', 'Bijwasan', 'Palam',
  ],
  'Central Delhi': [
    'Sadar Bazar', 'Chandni Chowk', 'Matia Mahal', 'Ballimaran',
    'Karol Bagh', 'Patel Nagar', 'Delhi Cantonment',
    'Rajinder Nagar', 'New Delhi', 'R.K. Puram', 'Greater Kailash',
  ],
} as const;

export type ZoneName = keyof typeof ZONE_MAP;
