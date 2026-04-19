import { Constituency } from './delhiConstituencies';
import { CONSTITUENCY_REAL_DATA } from './constituencyRealData';
import CACHED_SCORES from '@/data/cache/constituency-scores.json';
import CACHED_ISSUES from '@/data/cache/constituency-issues-all.json';
import CACHED_TRENDING from '@/data/cache/constituency-trending-all.json';
import CACHED_OPPOSITION from '@/data/cache/constituency-opposition-all.json';

export type SentimentLabel = 'Positive' | 'Neutral' | 'Swing' | 'At Risk';

export interface SentimentMeta {
  label: SentimentLabel;
  color: string;
  fill: string;
  text: string;
}

export interface IssueItem {
  issue: string;
  percentage: number;
}

export interface TrendingPost {
  source: 'Twitter/X' | 'Facebook' | 'YouTube' | 'Instagram' | 'News';
  sourceColor: string;
  tone: 'Negative' | 'Positive' | 'Neutral';
  text: string;
  engagement: string;
  timestamp: string;
}

export interface OppositionActor {
  name: string;
  party: 'BJP' | 'AAP' | 'Congress' | 'Independent';
  activity: string;
  impact: string;
  reach: 'High reach' | 'Medium reach' | 'Low reach';
}

export interface BoothData {
  id: string;
  index: number;
  score: number;
  weeklyChange: number;
  label: SentimentLabel;
}

export interface BoothDetail {
  booth: BoothData;
  estimatedVoters: number;
  signalsTracked: number;
  partyLeaning: string;
  oppositionPresence: 'High' | 'Medium' | 'Low';
  topIssues: Array<IssueItem & { tone: 'Positive' | 'Negative' }>;
  recentSignals: { source: 'Twitter' | 'WhatsApp'; text: string; time: string }[];
  outreachStatus: string;
  outreachPriority: string;
  outreachAction: string;
  outreachFocus: string;
}

const NEGATIVE_ISSUES = [
  'Water shortage',
  'Power outages / load shedding',
  'Unemployment & jobs',
  'Road conditions & potholes',
  'Waterlogging in monsoon',
  'Hospital & healthcare access',
  'School quality & seats',
  'Rising prices & inflation',
  'Public transport gaps',
  'Garbage collection',
  'Sewage overflow',
  'Air & noise pollution',
];

const POSITIVE_ISSUES = [
  'Free electricity (0–200 units)',
  'Mohalla Clinics',
  'Metro expansion',
  'Road repair & new flyovers',
  'CCTV safety network',
  'New government schools',
  'Bus fleet expansion',
  'Park & green space development',
  'Door-step ration delivery',
  'Free water supply',
  "Women's bus pass scheme",
];

const NEGATIVE_TEMPLATES = [
  '#{constituency} mein paani ki bahut badi samasya hai. Roz ghanton ki katoti. Koi sun raha hai? #DelhiWaterCrisis',
  'Ground report: Why voters in {constituency} are angry this election cycle — 41k views and counting',
  'Residents in {constituency} claim garbage pickup has slipped this month. Local debate heating up fast.',
];

const POSITIVE_TEMPLATES = [
  'Mohalla Clinic in {constituency} has changed everything. Mother got treated for free. Real change on the ground.',
  'Ward volunteers in {constituency} say metro connectivity upgrade reduced commute stress significantly.',
];

const NEUTRAL_TEMPLATES = [
  'Audio spreading fast in {constituency} — local MLA vs opposition debate on development. Over 3,000 forwards.',
  '{constituency} ward groups discussing roadworks timeline after Sunday townhall. Mixed reactions so far.',
];

const SOURCE_META: Record<TrendingPost['source'], string> = {
  'Twitter/X': '#1DA1F2',
  Facebook: '#3B5998',
  YouTube: '#FF0000',
  Instagram: '#E1306C',
  News: '#6366F1',
};

const ENGAGEMENT_POOL = [
  '14.2k views · 847 reposts',
  '9.1k views · 412 comments',
  '7.8k shares · 3.4k reactions',
  '21.4k views · 1.2k shares',
  '5.9k saves · 680 comments',
];

const TIMESTAMP_POOL = ['2 hrs ago', '3 hrs ago', '4 hrs ago', '55 min ago', '1 hr ago'];

const OPPOSITION_NAME_POOL = {
  BJP: ['Ankit Sharma', 'Meera Chaudhary', 'Rohan Tiwari', 'Vikas Malhotra'],
  AAP: ['Suresh Dahiya', 'Nidhi Saxena', 'Arjun Bansal', 'Neha Tomar'],
  Congress: ['Rahul Vashisht', 'Farah Naaz', 'Danish Qureshi', 'Sonia Rawat'],
  Independent: ['Local Residents Front', 'Nagrik Vikas Manch', 'Ward Civic Forum'],
} as const;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const getConstituencySeed = (constituency: Constituency): number =>
  constituency.name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

// Fetch real sentiment score from API
// Endpoint: GET /api/sentiment/constituency/:id
// Returns: { current: { sentiment_score }, trend: [...] }
export async function getSentimentScoreAsync(constituency: Constituency): Promise<number> {
  try {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
    const response = await fetch(`${API_BASE_URL}/api/sentiment/constituency/${constituency.id}`);

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const data = await response.json();

    // Convert 0-900 CIBIL score to 0-100 percentage for display
    if (data.current && typeof data.current.sentiment_score === 'number') {
      return Math.round((data.current.sentiment_score / 900) * 100);
    }

    throw new Error('Invalid API response format');
  } catch (error) {
    console.warn(`Failed to fetch sentiment for ${constituency.name}:`, error);
    // Check cache first
    const cached = (CACHED_SCORES as any)[String(constituency.id)];
    if (cached?.current?.sentiment_score != null) {
      const raw = cached.current.sentiment_score;
      return Math.max(0, Math.min(100, Math.round(raw / 9)));
    }
    return getSentimentScoreFallback(constituency);
  }
}

// Synchronous version for backward compatibility - uses cached or mock data
export function getSentimentScore(constituency: Constituency): number {
  if (typeof constituency.sentimentScore === 'number') {
    return constituency.sentimentScore;
  }

  // Return mock data synchronously (will be replaced by async version in components)
  return getSentimentScoreFallback(constituency);
}

// Fallback mock data generator
function getSentimentScoreFallback(constituency: Constituency): number {
  const seed = getConstituencySeed(constituency);
  const base = constituency.party === 'BJP' ? 55 : 52;
  return Math.min(92, Math.max(28, base + (seed % 35) - 10));
}

export const getSentimentLabel = (score: number): SentimentMeta => {
  if (score >= 65) {
    return { label: 'Positive', color: '#22c55e', fill: '#dcfce7', text: '#166534' };
  }

  if (score >= 50) {
    return { label: 'Neutral', color: '#f59e0b', fill: '#fef9c3', text: '#854d0e' };
  }

  if (score >= 42) {
    return { label: 'Swing', color: '#8b5cf6', fill: '#ede9fe', text: '#4c1d95' };
  }

  return { label: 'At Risk', color: '#ef4444', fill: '#fee2e2', text: '#991b1b' };
};

// Fetch real weekly change from API trend data
export async function getWeeklyChangeAsync(constituency: Constituency): Promise<number> {
  try {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
    const response = await fetch(`${API_BASE_URL}/api/sentiment/constituency/${constituency.id}`);

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const data = await response.json();

    // Calculate weekly change from trend data
    if (data.trend && Array.isArray(data.trend) && data.trend.length >= 2) {
      const latest = data.trend[data.trend.length - 1];
      const weekAgo = data.trend[0];

      if (latest && weekAgo && latest.avg_score && weekAgo.avg_score) {
        // Convert 0-900 scores to percentage change
        const latestPct = (latest.avg_score / 900) * 100;
        const weekAgoPct = (weekAgo.avg_score / 900) * 100;
        return Math.round(latestPct - weekAgoPct);
      }
    }

    // If no trend data, return 0 (no change)
    return 0;
  } catch (error) {
    console.warn(`Failed to fetch weekly change for ${constituency.name}:`, error);
    // Check cache first
    const cached = (CACHED_SCORES as any)[String(constituency.id)];
    if (cached?.trend && Array.isArray(cached.trend) && cached.trend.length >= 2) {
      const latest = cached.trend[cached.trend.length - 1];
      const weekAgo = cached.trend[0];
      if (latest?.avg_score && weekAgo?.avg_score) {
        const latestPct = (parseFloat(latest.avg_score) / 900) * 100;
        const weekAgoPct = (parseFloat(weekAgo.avg_score) / 900) * 100;
        return Math.round(latestPct - weekAgoPct);
      }
    }
    return getWeeklyChangeFallback(constituency);
  }
}

// Synchronous version for backward compatibility
export const getWeeklyChange = (constituency: Constituency): number => {
  return getWeeklyChangeFallback(constituency);
};

// Fallback mock data
function getWeeklyChangeFallback(constituency: Constituency): number {
  const seed = getConstituencySeed(constituency);
  return (seed % 13) - 6;
}

export const getApprovalScore = (constituency: Constituency): number => {
  const seed = getConstituencySeed(constituency);
  return 38 + (seed % 28);
};

export const getOppositionScore = (constituency: Constituency): number => {
  const seed = getConstituencySeed(constituency);
  return 15 + (seed % 18);
};

export const getUndecidedScore = (ruling: number, opposition: number): number => {
  const undecided = 100 - ruling - opposition;
  if (undecided >= 8) {
    return undecided;
  }

  const shortfall = 8 - undecided;
  const adjustedRuling = Math.max(35, ruling - shortfall);
  return Math.max(8, 100 - adjustedRuling - opposition);
};

const pickUniqueItems = (pool: string[], count: number, seed: number, offset: number): string[] => {
  const chosen: string[] = [];
  let cursor = (seed + offset) % pool.length;

  while (chosen.length < count) {
    const candidate = pool[cursor % pool.length];
    if (!chosen.includes(candidate)) {
      chosen.push(candidate);
    }
    cursor += 3;
  }

  return chosen;
};

export const getIssueDrivers = (constituency: Constituency): { negative: IssueItem[]; positive: IssueItem[] } => {
  const realData = CONSTITUENCY_REAL_DATA[constituency.id];
  if (realData?.issues) {
    return { negative: realData.issues.negative, positive: realData.issues.positive };
  }

  const seed = getConstituencySeed(constituency);
  const negativeIssues = pickUniqueItems(NEGATIVE_ISSUES, 4, seed, 1).map((issue, idx) => ({
    issue,
    percentage: 48 + ((seed + idx * 7) % 35),
  }));

  const positiveIssues = pickUniqueItems(POSITIVE_ISSUES, 4, seed, 2).map((issue, idx) => ({
    issue,
    percentage: 46 + ((seed + idx * 9) % 33),
  }));

  return { negative: negativeIssues, positive: positiveIssues };
};

const templateText = (template: string, constituencyName: string): string =>
  template
    .replace(/\{constituency\}/g, constituencyName)
    .replace(/#\{constituency\}/g, `#${constituencyName}`);

export const getTrendingPosts = (constituency: Constituency): TrendingPost[] => {
  const realData = CONSTITUENCY_REAL_DATA[constituency.id];
  if (realData?.trendingPosts?.length) {
    return realData.trendingPosts.map((p) => ({
      source: p.source as TrendingPost['source'],
      sourceColor: SOURCE_META[p.source as TrendingPost['source']] || '#6b7280',
      tone: p.tone as TrendingPost['tone'],
      text: p.text,
      engagement: p.engagement,
      timestamp: p.timestamp,
    }));
  }

  const seed = getConstituencySeed(constituency);
  const sources: TrendingPost['source'][] = ['Twitter/X', 'Facebook', 'YouTube', 'Instagram', 'News'];

  return Array.from({ length: 4 }).map((_, idx) => {
    const source = sources[(seed + idx) % sources.length];
    const tone: TrendingPost['tone'] = idx === 0 ? 'Negative' : idx === 1 ? 'Positive' : idx === 2 ? 'Neutral' : 'Negative';

    const templatePool = tone === 'Negative' ? NEGATIVE_TEMPLATES : tone === 'Positive' ? POSITIVE_TEMPLATES : NEUTRAL_TEMPLATES;
    const template = templatePool[(seed + idx * 2) % templatePool.length];

    return {
      source,
      sourceColor: SOURCE_META[source],
      tone,
      text: templateText(template, constituency.name),
      engagement: ENGAGEMENT_POOL[(seed + idx) % ENGAGEMENT_POOL.length],
      timestamp: TIMESTAMP_POOL[(seed + idx * 2) % TIMESTAMP_POOL.length],
    };
  });
};

const getOppositionParties = (rulingParty: Constituency['party']): OppositionActor['party'][] =>
  rulingParty === 'AAP' ? ['BJP', 'Congress', 'Independent'] : ['AAP', 'Congress', 'Independent'];

export const getOppositionActors = (constituency: Constituency): OppositionActor[] => {
  const realData = CONSTITUENCY_REAL_DATA[constituency.id];
  if (realData?.opposition?.length) {
    return realData.opposition as OppositionActor[];
  }

  const seed = getConstituencySeed(constituency);
  const parties = getOppositionParties(constituency.party);
  const reachPool: OppositionActor['reach'][] = ['High reach', 'Medium reach', 'Low reach'];
  const impactPool = ['-9%', '-4%', 'Minimal'];

  return parties.map((party, idx) => {
    const names = OPPOSITION_NAME_POOL[party];
    const name = names[(seed + idx) % names.length];

    return {
      name,
      party,
      activity: `Running door-to-door campaign in ${constituency.name} since Feb 2025`,
      impact: impactPool[idx],
      reach: reachPool[idx],
    };
  });
};

// TODO: Replace with live booth data API
// Endpoint: GET /api/sentiment/booth/:constituencyId/:boothId
// Returns: { score: number, signals: number, topIssues: string[], recentPosts: Post[] }
export const getBoothData = (constituency: Constituency): BoothData[] => {
  const baseSeed = getConstituencySeed(constituency);
  const constituencyScore = getSentimentScore(constituency);

  return Array.from({ length: 20 }).map((_, idx) => {
    const boothIndex = idx + 1;
    const variation = ((baseSeed + boothIndex * 11) % 31) - 15;
    const score = clamp(constituencyScore + variation, 28, 92);

    return {
      id: `B-${String(boothIndex).padStart(2, '0')}`,
      index: boothIndex,
      score,
      weeklyChange: ((baseSeed + boothIndex * 5) % 9) - 4,
      label: getSentimentLabel(score).label,
    };
  });
};

const getPartyLeaning = (constituency: Constituency, score: number): string => `${constituency.party} ${score}%`;

const getOppositionPresence = (score: number): 'High' | 'Medium' | 'Low' => {
  if (score < 50) {
    return 'High';
  }
  if (score <= 62) {
    return 'Medium';
  }
  return 'Low';
};

const getOutreachRecommendation = (score: number): Pick<BoothDetail, 'outreachStatus' | 'outreachPriority' | 'outreachAction'> => {
  if (score >= 65) {
    return {
      outreachStatus: 'Strong — maintain presence',
      outreachPriority: 'Low',
      outreachAction: 'Keep current volunteer cadence',
    };
  }

  if (score >= 50) {
    return {
      outreachStatus: 'Moderate — needs engagement',
      outreachPriority: 'Medium',
      outreachAction: '2 volunteer visits this week',
    };
  }

  if (score >= 42) {
    return {
      outreachStatus: 'Swing zone — priority target',
      outreachPriority: 'High',
      outreachAction: 'Daily canvassing + senior leader visit',
    };
  }

  return {
    outreachStatus: 'Critical — immediate action needed',
    outreachPriority: 'Urgent',
    outreachAction: 'Emergency outreach team deployment',
  };
};

export const getBoothDetail = (constituency: Constituency, booth: BoothData): BoothDetail => {
  const seed = getConstituencySeed(constituency);
  const estimatedBase = constituency.voters / 20;
  const votersVariationFactor = 0.95 + ((seed + booth.index) % 11) / 100;
  const estimatedVoters = Math.round(estimatedBase * votersVariationFactor);
  const signalsTracked = 200 + ((seed * booth.index) % 400);

  const issuePool = [...NEGATIVE_ISSUES, ...POSITIVE_ISSUES];
  const topIssues = Array.from({ length: 3 }).map((_, idx) => {
    const issue = issuePool[(seed + booth.index + idx * 2) % issuePool.length];
    const percentage = 48 + ((seed + booth.index * (idx + 2)) % 28);
    const tone: 'Positive' | 'Negative' = POSITIVE_ISSUES.includes(issue) ? 'Positive' : 'Negative';

    return { issue, percentage, tone };
  });

  const recommendation = getOutreachRecommendation(booth.score);

  return {
    booth,
    estimatedVoters,
    signalsTracked,
    partyLeaning: getPartyLeaning(constituency, booth.score),
    oppositionPresence: getOppositionPresence(booth.score),
    topIssues,
    recentSignals: [
      {
        source: 'Twitter',
        text: `"Paani nahi aata ${booth.id} area mein..."`,
        time: '2 hrs ago',
      },
      {
        source: 'WhatsApp',
        text: '"Forwarded audio on MLA visit..."',
        time: '4 hrs ago',
      },
    ],
    outreachStatus: recommendation.outreachStatus,
    outreachPriority: recommendation.outreachPriority,
    outreachAction: recommendation.outreachAction,
    outreachFocus: 'Free electricity + Water pipeline update',
  };
};

export const buildOutreachPrompt = (constituency: Constituency, boothDetail: BoothDetail): string => {
  const topIssueNames = boothDetail.topIssues.map((item) => item.issue).join(', ');

  return `Generate a specific field outreach plan for Booth ${boothDetail.booth.id} in ${constituency.name} constituency, ${constituency.district}, Delhi.\nMLA is ${constituency.mla} from ${constituency.party}. Booth sentiment is ${boothDetail.booth.score}%.\nTop issues in this booth: ${topIssueNames}.\nStatus: ${boothDetail.outreachStatus}.\nProvide: door-to-door messaging script, volunteer deployment schedule for this week,\nissue-resolution escalation steps, and social media content suggestions for this area.`;
};

// Fetch real issue drivers from API
export async function getIssueDriversAsync(constituency: Constituency): Promise<{ negative: IssueItem[]; positive: IssueItem[] }> {
  try {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
    const response = await fetch(`${API_BASE_URL}/api/sentiment/constituency/${constituency.id}/issues`);
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const data = await response.json();
    if (data.success && (data.negative.length > 0 || data.positive.length > 0)) {
      return { negative: data.negative, positive: data.positive };
    }
    throw new Error('No issue data');
  } catch (error) {
    console.warn(`Failed to fetch issues for ${constituency.name}:`, error);
    const cached = (CACHED_ISSUES as any)[String(constituency.id)];
    if (cached?.negative && cached?.positive) {
      return { negative: cached.negative, positive: cached.positive };
    }
    return getIssueDrivers(constituency);
  }
}

// Fetch real trending posts from API
export async function getTrendingPostsAsync(constituency: Constituency): Promise<TrendingPost[]> {
  try {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
    const response = await fetch(`${API_BASE_URL}/api/sentiment/constituency/${constituency.id}/trending`);
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const data = await response.json();
    if (data.success && data.posts.length > 0) {
      return data.posts.map((p: { source: string; text: string; tone: string; engagement: string; timestamp: string }) => ({
        source: p.source as TrendingPost['source'],
        sourceColor: SOURCE_META[p.source as TrendingPost['source']] || '#6b7280',
        tone: p.tone as TrendingPost['tone'],
        text: p.text,
        engagement: p.engagement,
        timestamp: p.timestamp,
      }));
    }
    throw new Error('No trending data');
  } catch (error) {
    console.warn(`Failed to fetch trending posts for ${constituency.name}:`, error);
    const cached = (CACHED_TRENDING as any)[String(constituency.id)];
    if (cached?.posts?.length) {
      return cached.posts.map((p: { source: string; text: string; tone: string; engagement: string; timestamp: string }) => ({
        source: p.source as TrendingPost['source'],
        sourceColor: SOURCE_META[p.source as TrendingPost['source']] || '#6b7280',
        tone: p.tone as TrendingPost['tone'],
        text: p.text,
        engagement: p.engagement,
        timestamp: p.timestamp,
      }));
    }
    return getTrendingPosts(constituency);
  }
}

// Fetch real opposition actors from API
export async function getOppositionActorsAsync(constituency: Constituency): Promise<OppositionActor[]> {
  try {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
    const response = await fetch(`${API_BASE_URL}/api/sentiment/constituency/${constituency.id}/opposition`);
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const data = await response.json();
    if (data.success && data.actors.length > 0) {
      return data.actors as OppositionActor[];
    }
    throw new Error('No opposition data');
  } catch (error) {
    console.warn(`Failed to fetch opposition for ${constituency.name}:`, error);
    const cached = (CACHED_OPPOSITION as any)[String(constituency.id)];
    if (cached?.actors?.length) {
      return cached.actors as OppositionActor[];
    }
    return getOppositionActors(constituency);
  }
}

export const formatLakh = (value: number): string => `${(value / 100000).toFixed(2)}L`;

export const getPartyColor = (party: string): string => {
  if (party === 'BJP') {
    return '#FF9933';
  }

  if (party === 'AAP') {
    return '#0066CC';
  }

  if (party === 'Congress') {
    return '#19AAED';
  }

  return '#6b7280';
};
