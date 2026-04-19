import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Building2,
  ChevronRight,
  ClipboardCopy,
  Lightbulb,
  MapPinned,
  Map,
  Radar,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { DelhiCommandMap } from './DelhiCommandMap';
import { DELHI_ASSEMBLY_META } from '../../data/delhiConstituencies';
import { leadingPartyFromShares, PARTY_BRAND } from '../../data/politicalMapPalette';
import { Component as InfiniteGrid } from '../ui/the-infinite-grid';

type HeatmapMode = 'constituency-booth' | 'sentiment' | 'party-preference';

type HeatmapSectionId = HeatmapMode | 'ai-insights';

/** Sidebar labels for the briefing tab (not a coloured map). */
type FilterState = {
  state: string;
  district: string;
  constituency: string;
  timeRange: string;
  issueTopic: string;
};

type BoothData = {
  id: string;
  boothNumber: string;
  constituencyId: string;
  x: number;
  y: number;
  intensity: 'high' | 'moderate' | 'stable';
  totalReports: number;
  topIssues: string[];
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
  };
  summary: string;
};

type RegionData = {
  id: string;
  name: string;
  district: string;
  path: string;
  centerX: number;
  centerY: number;
  totalBooths: number;
  activeComplaints: number;
  topIssues: string[];
  negativeSentiment: number;
  politicalRisk: 'Low' | 'Medium' | 'High';
  summaryInsight: string;
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
    dominantIssue: string;
    trendDelta: number;
    themes: string[];
    aiInsight: string;
  };
  partyPreference: {
    BJP: number;
    AAP: number;
    Congress: number;
    Others: number;
    trendParty: 'BJP' | 'AAP' | 'Congress' | 'Others';
    trendDelta: number;
    keyIssues: string[];
  };
};

type GeoPayload = {
  regions: RegionData[];
  booths: BoothData[];
  insights: string[];
};

const MAP_MODES: Array<{
  key: HeatmapMode;
  label: string;
  shortLabel: string;
  blurb: string;
  icon: React.ElementType;
  /** One-line mission statement for this mode. */
  purpose: string;
  /** What the operator should understand in plain language. */
  detail: string;
  /** Short bullets: what you can do with this view. */
  operatorActions: string[];
  /** How constituency colours on the map should be read. */
  mapColorsExplain: string;
  /** Who this mode is for. */
  bestFor: string;
}> = [
  {
    key: 'constituency-booth',
    label: 'Complaints and booth-level focus',
    shortLabel: 'Complaints & booths',
    blurb: 'Shows where public grievances are concentrated — for deployment and follow-up.',
    icon: MapPinned,
    purpose: 'See which assembly areas and booths are under the most pressure from complaints and feedback, before issues spread in the media.',
    detail:
      'Each area combines indicative counts from helplines, ward feedback, and online discussion (demo data until your systems are connected). Darker red on the map means more open grievances in that area for the dates and topic you selected — not a final official count.',
    operatorActions: [
      'Decide which districts or wards need visits or department escalation first.',
      'Open a specific polling booth when you need booth-level detail.',
      'Note the planning priority tag (high / medium / low) as one input alongside field reports.',
    ],
    mapColorsExplain:
      'Darker colour = relatively more grievances in that constituency for your filters. Lighter green = relatively fewer in this view.',
    bestFor: 'Chief Minister’s Office reviews, district administration, and field coordination.',
  },
  {
    key: 'sentiment',
    label: 'Public mood by constituency',
    shortLabel: 'Public mood',
    blurb: 'Where people sound more worried or dissatisfied — not an election survey.',
    icon: Radar,
    purpose: 'Spot where dissatisfaction is higher and which issues dominate conversation, so communication and service teams can respond early.',
    detail:
      'The score is an indicative blend of civic and social signals. It is not a vote share and not an official poll. Greener areas mean relatively more neutral or positive tone; redder areas mean a larger share of negative discussion in the sample.',
    operatorActions: [
      'Compare areas to see where negative tone is unusually high.',
      'Read the main issues listed for the selected constituency.',
      'Use the briefing & alerts tab for a one-page written summary for meetings.',
    ],
    mapColorsExplain:
      'Colour moves from green toward red as the share of negative discussion rises. Compare neighbouring constituencies to see local contrasts.',
    bestFor: 'Information officers, issue-management teams, and programme communications.',
  },
  {
    key: 'party-preference',
    label: 'Political leaning by constituency (indicative)',
    shortLabel: 'Political leaning',
    blurb: 'Illustrative view of which party is ahead in conversation — not Election Commission results.',
    icon: Building2,
    purpose: 'Understand where races look tight or one-sided in this sample, to plan engagement — always cross-check with ground reports and official outcomes.',
    detail:
      'Figures are illustrative only (panels and topics in the demo; you can replace with your surveys). Colour shows which party leads in the model: BJP (saffron tone), Congress (green), AAP (blue). Where the gap is small, the colour looks lighter; where the gap is large, it looks stronger.',
    operatorActions: [
      'See which assembly areas lean toward which party in the current filter.',
      'Read momentum and linked issues in the constituency detail panel.',
      'Treat very close margins (roughly under five percentage points) as needing ground confirmation.',
    ],
    mapColorsExplain:
      'Each constituency is coloured by the leading party in the model. A lighter fill means a closer second place; a stronger fill means a wider lead.',
    bestFor: 'Political liaison, campaign planning, and inter-department briefings — with clear “indicative only” caveats.',
  },
];

const STATE_OPTIONS = ['Delhi', 'Uttar Pradesh', 'Maharashtra', 'Bihar', 'Rajasthan', 'Karnataka'];
const TIME_RANGE_OPTIONS = ['Last 24 hours', 'Last 7 days', 'Last 30 days', 'Last 3 months'];
const ISSUE_OPTIONS = [
  'All Issues',
  'Water Supply',
  'Electricity',
  'Road Infrastructure',
  'Public Transport',
  'Healthcare',
  'Women Safety',
  'Unemployment',
];

const FALLBACK_DELHI: GeoPayload = {
  regions: [
    {
      id: 'delhi-north',
      name: 'Delhi North',
      district: 'North District',
      path: 'M120 85 L250 70 L280 145 L170 165 L110 130 Z',
      centerX: 185,
      centerY: 120,
      totalBooths: 214,
      activeComplaints: 642,
      topIssues: ['Water Supply', 'Electricity', 'Transport'],
      negativeSentiment: 44,
      politicalRisk: 'Medium',
      summaryInsight: 'Civic dissatisfaction rising due to water supply complaints in multiple wards.',
      sentiment: {
        positive: 22,
        neutral: 34,
        negative: 44,
        dominantIssue: 'Water Supply',
        trendDelta: 8,
        themes: ['Irregular pipeline schedule', 'Transformer overload', 'Commuter frustration'],
        aiInsight: 'Water and electricity complaints are compounding negative sentiment in high-turnout clusters.',
      },
      partyPreference: {
        BJP: 42,
        AAP: 38,
        Congress: 14,
        Others: 6,
        trendParty: 'AAP',
        trendDelta: 4,
        keyIssues: ['Electricity pricing', 'Public transport congestion'],
      },
    },
    {
      id: 'new-delhi',
      name: 'New Delhi',
      district: 'New Delhi District',
      path: 'M262 168 L345 155 L375 218 L298 246 L244 215 Z',
      centerX: 305,
      centerY: 198,
      totalBooths: 176,
      activeComplaints: 384,
      topIssues: ['Public Transport', 'Women Safety', 'Road Infrastructure'],
      negativeSentiment: 34,
      politicalRisk: 'Low',
      summaryInsight: 'Transport delay concerns persist but sentiment is comparatively stable in central wards.',
      sentiment: {
        positive: 36,
        neutral: 30,
        negative: 34,
        dominantIssue: 'Public Transport',
        trendDelta: 3,
        themes: ['Metro delay chatter', 'Bus frequency complaints', 'Late-evening safety'],
        aiInsight: 'Public transport remains the dominant mood driver, but positive recovery is visible in office clusters.',
      },
      partyPreference: {
        BJP: 37,
        AAP: 41,
        Congress: 16,
        Others: 6,
        trendParty: 'AAP',
        trendDelta: 3,
        keyIssues: ['Metro delays', 'Women safety lighting'],
      },
    },
    {
      id: 'central-delhi',
      name: 'Central Delhi',
      district: 'Central District',
      path: 'M232 176 L306 168 L332 224 L270 254 L220 224 Z',
      centerX: 272,
      centerY: 208,
      totalBooths: 163,
      activeComplaints: 338,
      topIssues: ['Public Transport', 'Parking', 'Women Safety'],
      negativeSentiment: 33,
      politicalRisk: 'Low',
      summaryInsight: 'Traffic bottlenecks and parking pressure drive complaints in market-heavy central pockets.',
      sentiment: {
        positive: 35,
        neutral: 32,
        negative: 33,
        dominantIssue: 'Public transport and parking pressure',
        trendDelta: 3,
        themes: ['Signal congestion', 'Parking spillovers', 'Evening safety'],
        aiInsight: 'Sentiment remains mixed with steady pressure near commercial zones and transport hubs.',
      },
      partyPreference: {
        BJP: 36,
        AAP: 42,
        Congress: 16,
        Others: 6,
        trendParty: 'AAP',
        trendDelta: 2,
        keyIssues: ['Parking management', 'Market connectivity'],
      },
    },
    {
      id: 'south-delhi',
      name: 'South Delhi',
      district: 'South District',
      path: 'M220 258 L335 250 L372 335 L242 352 L190 306 Z',
      centerX: 282,
      centerY: 300,
      totalBooths: 198,
      activeComplaints: 428,
      topIssues: ['Road Infrastructure', 'Water Supply', 'Transport'],
      negativeSentiment: 39,
      politicalRisk: 'Medium',
      summaryInsight: 'Road and water grievances continue in mixed urban-residential belts.',
      sentiment: {
        positive: 29,
        neutral: 32,
        negative: 39,
        dominantIssue: 'Transport congestion',
        trendDelta: 9,
        themes: ['Commuter delays', 'Road patchwork criticism', 'Water pressure drops'],
        aiInsight: 'Transport complaints are driving sentiment decline in multiple urban wards.',
      },
      partyPreference: {
        BJP: 35,
        AAP: 44,
        Congress: 15,
        Others: 6,
        trendParty: 'AAP',
        trendDelta: 5,
        keyIssues: ['Road quality', 'Water supply reliability'],
      },
    },
    {
      id: 'east-delhi',
      name: 'East Delhi',
      district: 'East District',
      path: 'M374 205 L472 186 L512 252 L430 290 L372 252 Z',
      centerX: 438,
      centerY: 236,
      totalBooths: 187,
      activeComplaints: 471,
      topIssues: ['Electricity', 'Unemployment', 'Road Infrastructure'],
      negativeSentiment: 46,
      politicalRisk: 'High',
      summaryInsight: 'Electricity outage and employment concerns are accelerating dissatisfaction.',
      sentiment: {
        positive: 20,
        neutral: 34,
        negative: 46,
        dominantIssue: 'Electricity outages',
        trendDelta: 11,
        themes: ['Peak-hour outages', 'Industrial slowdown', 'Drainage failures'],
        aiInsight: 'Negative sentiment pockets are deepening around outage-heavy industrial corridors.',
      },
      partyPreference: {
        BJP: 39,
        AAP: 40,
        Congress: 15,
        Others: 6,
        trendParty: 'AAP',
        trendDelta: 2,
        keyIssues: ['Power outages', 'Livelihood concerns'],
      },
    },
    {
      id: 'north-east-delhi',
      name: 'North East Delhi',
      district: 'North East District',
      path: 'M386 88 L500 70 L540 144 L454 174 L392 142 Z',
      centerX: 462,
      centerY: 122,
      totalBooths: 224,
      activeComplaints: 689,
      topIssues: ['Electricity', 'Garbage Collection', 'Women Safety'],
      negativeSentiment: 52,
      politicalRisk: 'High',
      summaryInsight: 'Complaint intensity remains elevated across dense ward clusters.',
      sentiment: {
        positive: 16,
        neutral: 32,
        negative: 52,
        dominantIssue: 'Electricity billing and outages',
        trendDelta: 12,
        themes: ['Billing spikes', 'Sanitation concerns', 'Safety narratives'],
        aiInsight: 'Multiple wards are showing synchronized negative sentiment due to utility and sanitation complaints.',
      },
      partyPreference: {
        BJP: 45,
        AAP: 34,
        Congress: 14,
        Others: 7,
        trendParty: 'BJP',
        trendDelta: 3,
        keyIssues: ['Power bills', 'Sanitation reliability'],
      },
    },
    {
      id: 'north-west-delhi',
      name: 'North West Delhi',
      district: 'North West District',
      path: 'M54 142 L150 130 L186 200 L110 238 L42 202 Z',
      centerX: 111,
      centerY: 182,
      totalBooths: 231,
      activeComplaints: 534,
      topIssues: ['Road Infrastructure', 'Public Transport', 'Water Supply'],
      negativeSentiment: 41,
      politicalRisk: 'Medium',
      summaryInsight: 'Road and last-mile transport concerns remain persistent in peripheral settlements.',
      sentiment: {
        positive: 24,
        neutral: 35,
        negative: 41,
        dominantIssue: 'Road and bus connectivity',
        trendDelta: 6,
        themes: ['Road quality', 'Feeder bus gaps', 'Water pressure'],
        aiInsight: 'Mobility issues continue to suppress positive sentiment despite moderate service improvements.',
      },
      partyPreference: {
        BJP: 43,
        AAP: 36,
        Congress: 14,
        Others: 7,
        trendParty: 'BJP',
        trendDelta: 2,
        keyIssues: ['Road upkeep', 'Feeder connectivity'],
      },
    },
    {
      id: 'west-delhi',
      name: 'West Delhi',
      district: 'West District',
      path: 'M118 244 L226 224 L244 298 L138 332 L88 280 Z',
      centerX: 170,
      centerY: 274,
      totalBooths: 201,
      activeComplaints: 452,
      topIssues: ['Electricity', 'Education', 'Public Transport'],
      negativeSentiment: 38,
      politicalRisk: 'Medium',
      summaryInsight: 'Electricity reliability issues continue to impact market and residential pockets.',
      sentiment: {
        positive: 28,
        neutral: 34,
        negative: 38,
        dominantIssue: 'Electricity reliability',
        trendDelta: 5,
        themes: ['Transformer load', 'School infra complaints', 'Bus punctuality'],
        aiInsight: 'Power reliability remains the largest sentiment drag, especially in mixed commercial wards.',
      },
      partyPreference: {
        BJP: 40,
        AAP: 37,
        Congress: 16,
        Others: 7,
        trendParty: 'AAP',
        trendDelta: 1,
        keyIssues: ['Transformer failures', 'School infrastructure'],
      },
    },
    {
      id: 'south-east-delhi',
      name: 'South East Delhi',
      district: 'South East District',
      path: 'M384 294 L490 272 L534 342 L438 384 L368 334 Z',
      centerX: 454,
      centerY: 328,
      totalBooths: 186,
      activeComplaints: 389,
      topIssues: ['Garbage Collection', 'Water Supply', 'Healthcare'],
      negativeSentiment: 35,
      politicalRisk: 'Low',
      summaryInsight: 'Sanitation concerns are concentrated in clustered industrial-residential pockets.',
      sentiment: {
        positive: 32,
        neutral: 33,
        negative: 35,
        dominantIssue: 'Garbage collection',
        trendDelta: 4,
        themes: ['Waste disposal backlog', 'Low-pressure water', 'Clinic access'],
        aiInsight: 'Sentiment remains mixed with localized deterioration near sanitation backlog corridors.',
      },
      partyPreference: {
        BJP: 33,
        AAP: 45,
        Congress: 15,
        Others: 7,
        trendParty: 'AAP',
        trendDelta: 4,
        keyIssues: ['Sanitation operations', 'Water pressure consistency'],
      },
    },
    {
      id: 'south-west-delhi',
      name: 'South West Delhi',
      district: 'South West District',
      path: 'M136 308 L228 286 L268 344 L180 386 L116 344 Z',
      centerX: 186,
      centerY: 340,
      totalBooths: 191,
      activeComplaints: 401,
      topIssues: ['Water Supply', 'Road Infrastructure', 'Public Transport'],
      negativeSentiment: 37,
      politicalRisk: 'Medium',
      summaryInsight: 'Mixed urban-village belts are reporting recurring tanker delays and feeder road wear.',
      sentiment: {
        positive: 30,
        neutral: 33,
        negative: 37,
        dominantIssue: 'Water supply reliability',
        trendDelta: 5,
        themes: ['Tanker dependency', 'Road patchwork', 'Bus route wait times'],
        aiInsight: 'Infrastructure-linked complaints are rising gradually in peri-urban clusters.',
      },
      partyPreference: {
        BJP: 44,
        AAP: 34,
        Congress: 15,
        Others: 7,
        trendParty: 'BJP',
        trendDelta: 2,
        keyIssues: ['Tanker water scheduling', 'Internal road quality'],
      },
    },
    {
      id: 'outer-delhi',
      name: 'Outer Delhi',
      district: 'South West District',
      path: 'M22 262 L104 304 L86 382 L22 402 L2 332 Z',
      centerX: 56,
      centerY: 342,
      totalBooths: 169,
      activeComplaints: 318,
      topIssues: ['Road Infrastructure', 'Water Supply', 'Transport'],
      negativeSentiment: 31,
      politicalRisk: 'Low',
      summaryInsight: 'Peripheral road and tanker dependency issues persist, but intensity remains moderate.',
      sentiment: {
        positive: 34,
        neutral: 35,
        negative: 31,
        dominantIssue: 'Road infrastructure',
        trendDelta: 2,
        themes: ['Rural road wear', 'Tanker scheduling', 'Bus route gaps'],
        aiInsight: 'Complaints are rising slowly; current trajectory suggests manageable risk with targeted service interventions.',
      },
      partyPreference: {
        BJP: 47,
        AAP: 31,
        Congress: 15,
        Others: 7,
        trendParty: 'BJP',
        trendDelta: 2,
        keyIssues: ['Road maintenance', 'Water access logistics'],
      },
    },
  ],
  booths: [
    { id: 'b-174', boothNumber: '174', constituencyId: 'delhi-north', x: 176, y: 126, intensity: 'high', totalReports: 84, topIssues: ['Water Supply', 'Electricity', 'Road Infrastructure'], sentiment: { positive: 22, neutral: 30, negative: 48 }, summary: 'Residents reporting irregular water supply and frequent electricity outages.' },
    { id: 'b-177', boothNumber: '177', constituencyId: 'delhi-north', x: 212, y: 110, intensity: 'moderate', totalReports: 49, topIssues: ['Water Supply', 'Transport'], sentiment: { positive: 27, neutral: 34, negative: 39 }, summary: 'Complaint volume remains elevated but stable over the last three days.' },
    { id: 'b-052', boothNumber: '052', constituencyId: 'new-delhi', x: 304, y: 200, intensity: 'stable', totalReports: 31, topIssues: ['Public Transport', 'Women Safety'], sentiment: { positive: 39, neutral: 33, negative: 28 }, summary: 'Transport complaints are visible, but overall mood remains comparatively stable.' },
    { id: 'b-058', boothNumber: '058', constituencyId: 'new-delhi', x: 327, y: 182, intensity: 'moderate', totalReports: 45, topIssues: ['Public Transport', 'Road Infrastructure'], sentiment: { positive: 34, neutral: 31, negative: 35 }, summary: 'Bus frequency and congestion complaints have increased this week.' },
    { id: 'b-066', boothNumber: '066', constituencyId: 'central-delhi', x: 270, y: 212, intensity: 'moderate', totalReports: 44, topIssues: ['Public Transport', 'Parking'], sentiment: { positive: 34, neutral: 33, negative: 33 }, summary: 'Market traffic and parking spillover remain recurring discussion themes.' },
    { id: 'b-071', boothNumber: '071', constituencyId: 'central-delhi', x: 246, y: 198, intensity: 'stable', totalReports: 30, topIssues: ['Women Safety', 'Transport'], sentiment: { positive: 37, neutral: 34, negative: 29 }, summary: 'Sentiment remains stable with localized evening-safety concerns.' },
    { id: 'b-229', boothNumber: '229', constituencyId: 'south-delhi', x: 265, y: 300, intensity: 'moderate', totalReports: 57, topIssues: ['Road Infrastructure', 'Water Supply'], sentiment: { positive: 26, neutral: 33, negative: 41 }, summary: 'Road patchwork and low water pressure continue to drive dissatisfaction.' },
    { id: 'b-231', boothNumber: '231', constituencyId: 'south-delhi', x: 302, y: 315, intensity: 'high', totalReports: 73, topIssues: ['Transport', 'Road Infrastructure'], sentiment: { positive: 21, neutral: 31, negative: 48 }, summary: 'Commuter delays are driving a high concentration of negative sentiment.' },
    { id: 'b-091', boothNumber: '091', constituencyId: 'east-delhi', x: 442, y: 238, intensity: 'high', totalReports: 78, topIssues: ['Electricity', 'Unemployment'], sentiment: { positive: 19, neutral: 29, negative: 52 }, summary: 'Power cuts and livelihood stress are combining into strong negative sentiment.' },
    { id: 'b-097', boothNumber: '097', constituencyId: 'east-delhi', x: 466, y: 256, intensity: 'moderate', totalReports: 55, topIssues: ['Electricity', 'Road Infrastructure'], sentiment: { positive: 23, neutral: 34, negative: 43 }, summary: 'Utility complaints remain the dominant local narrative.' },
    { id: 'b-301', boothNumber: '301', constituencyId: 'north-east-delhi', x: 455, y: 120, intensity: 'high', totalReports: 96, topIssues: ['Electricity', 'Garbage Collection', 'Women Safety'], sentiment: { positive: 14, neutral: 30, negative: 56 }, summary: 'High-intensity dissatisfaction driven by utilities and sanitation concerns.' },
    { id: 'b-307', boothNumber: '307', constituencyId: 'north-east-delhi', x: 486, y: 136, intensity: 'high', totalReports: 88, topIssues: ['Electricity', 'Women Safety'], sentiment: { positive: 16, neutral: 28, negative: 56 }, summary: 'Negative sentiment remains deep with recurring grievance spikes.' },
    { id: 'b-412', boothNumber: '412', constituencyId: 'north-west-delhi', x: 113, y: 186, intensity: 'moderate', totalReports: 52, topIssues: ['Road Infrastructure', 'Public Transport'], sentiment: { positive: 24, neutral: 36, negative: 40 }, summary: 'Road and feeder connectivity issues are the key concern clusters.' },
    { id: 'b-417', boothNumber: '417', constituencyId: 'north-west-delhi', x: 146, y: 202, intensity: 'stable', totalReports: 34, topIssues: ['Public Transport', 'Water Supply'], sentiment: { positive: 31, neutral: 35, negative: 34 }, summary: 'Conditions are stable with localized dissatisfaction around last-mile routes.' },
    { id: 'b-126', boothNumber: '126', constituencyId: 'west-delhi', x: 170, y: 274, intensity: 'moderate', totalReports: 61, topIssues: ['Electricity', 'Education'], sentiment: { positive: 27, neutral: 34, negative: 39 }, summary: 'Transformer overload and school infra concerns are recurring in complaints.' },
    { id: 'b-133', boothNumber: '133', constituencyId: 'west-delhi', x: 196, y: 288, intensity: 'stable', totalReports: 37, topIssues: ['Public Transport', 'Education'], sentiment: { positive: 33, neutral: 34, negative: 33 }, summary: 'Mood is balanced with mild improvement in feeder route punctuality.' },
    { id: 'b-501', boothNumber: '501', constituencyId: 'south-east-delhi', x: 451, y: 328, intensity: 'moderate', totalReports: 50, topIssues: ['Garbage Collection', 'Water Supply'], sentiment: { positive: 30, neutral: 32, negative: 38 }, summary: 'Sanitation backlog remains the largest complaint category in this cluster.' },
    { id: 'b-509', boothNumber: '509', constituencyId: 'south-east-delhi', x: 476, y: 346, intensity: 'stable', totalReports: 29, topIssues: ['Healthcare', 'Water Supply'], sentiment: { positive: 36, neutral: 34, negative: 30 }, summary: 'Healthcare access improvements have softened sentiment in nearby wards.' },
    { id: 'b-542', boothNumber: '542', constituencyId: 'south-west-delhi', x: 182, y: 346, intensity: 'moderate', totalReports: 53, topIssues: ['Water Supply', 'Road Infrastructure'], sentiment: { positive: 29, neutral: 33, negative: 38 }, summary: 'Repeated tanker delays and local road wear are driving moderate complaint volume.' },
    { id: 'b-548', boothNumber: '548', constituencyId: 'south-west-delhi', x: 212, y: 330, intensity: 'stable', totalReports: 35, topIssues: ['Public Transport', 'Water Supply'], sentiment: { positive: 33, neutral: 35, negative: 32 }, summary: 'Commuter and utility concerns persist but remain stable across the week.' },
    { id: 'b-601', boothNumber: '601', constituencyId: 'outer-delhi', x: 58, y: 342, intensity: 'stable', totalReports: 26, topIssues: ['Road Infrastructure', 'Water Supply'], sentiment: { positive: 35, neutral: 36, negative: 29 }, summary: 'Complaint volume is moderate with predictable infrastructure concerns.' },
    { id: 'b-606', boothNumber: '606', constituencyId: 'outer-delhi', x: 42, y: 366, intensity: 'moderate', totalReports: 41, topIssues: ['Road Infrastructure', 'Transport'], sentiment: { positive: 31, neutral: 35, negative: 34 }, summary: 'Road wear and bus frequency concerns are active but not yet escalating.' },
  ],
  insights: [
    'Sentiment deterioration detected across North East Delhi and East Delhi due to repeated electricity outages and sanitation complaints.',
    'Party preference is shifting toward AAP in urban central belts where transport reliability is dominating conversations.',
    'Water supply complaints are increasing across three adjacent constituencies: Delhi North, South Delhi, and South East Delhi.',
  ],
};

const districtByState: Record<string, string[]> = {
  Delhi: ['All Districts', ...new Set(FALLBACK_DELHI.regions.map((region) => region.district))],
  'Uttar Pradesh': ['All Districts', 'Lucknow', 'Varanasi', 'Kanpur'],
  Maharashtra: ['All Districts', 'Mumbai', 'Pune', 'Nagpur'],
  Bihar: ['All Districts', 'Patna', 'Gaya', 'Muzaffarpur'],
  Rajasthan: ['All Districts', 'Jaipur', 'Jodhpur', 'Kota'],
  Karnataka: ['All Districts', 'Bengaluru Urban', 'Mysuru', 'Belagavi'],
};

function modeLegend(mode: HeatmapMode, t: (key: string) => string) {
  if (mode === 'constituency-booth') {
    return {
      title: t('How to read grievance colours'),
      items: [
        { label: t('More grievances (red end of scale)'), color: '#dc2626' },
        { label: t('Moderate level'), color: '#f59e0b' },
        { label: t('Fewer grievances in this view (green)'), color: '#16a34a' },
      ],
    };
  }

  if (mode === 'sentiment') {
    return {
      title: t('How to read public mood colours'),
      items: [
        { label: t('More negative discussion (redder)'), color: '#dc2626' },
        { label: t('Less negative discussion (greener)'), color: '#22c55e' },
        { label: t('Compare areas by how strong the colour is'), color: '#f59e0b' },
      ],
    };
  }

  return {
    title: t('Sitting MLA party (Feb 2025 — map + symbols)'),
    items: [
      { label: t('BJP MLA areas (saffron) + BJP symbol marker'), color: PARTY_BRAND.BJP.fill },
      { label: t('AAP MLA areas (blue) + AAP symbol marker'), color: PARTY_BRAND.AAP.fill },
    ],
  };
}

function partyMargin(pp: RegionData['partyPreference']): { top: number; second: number; margin: number } {
  const sorted = [pp.BJP, pp.AAP, pp.Congress, pp.Others].sort((a, b) => b - a);
  return { top: sorted[0], second: sorted[1], margin: sorted[0] - sorted[1] };
}

export const HeatmapsCommandCenter = () => {
  const { t, currentLanguage } = useLanguage();
  const [activeSection, setActiveSection] = useState<HeatmapSectionId>('constituency-booth');
  const [mode, setMode] = useState<HeatmapMode>('constituency-booth');
  const [filters, setFilters] = useState<FilterState>({
    state: 'Delhi',
    district: 'All Districts',
    constituency: 'All Constituencies',
    timeRange: 'Last 7 days',
    issueTopic: 'All Issues',
  });

  const [geoData, setGeoData] = useState<GeoPayload>(FALLBACK_DELHI);
  const [loading, setLoading] = useState(false);
  const [geospatialApiEnabled, setGeospatialApiEnabled] = useState(false);
  const [selectedRegionId, setSelectedRegionId] = useState(FALLBACK_DELHI.regions[0].id);
  const [selectedBoothId, setSelectedBoothId] = useState<string | null>(FALLBACK_DELHI.booths[0].id);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const googleMapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

  const districtOptions = useMemo(
    () => districtByState[filters.state] ?? ['All Districts'],
    [filters.state],
  );

  const filteredRegions = useMemo(() => {
    const list = geoData.regions.filter((region) => {
      const districtMatch = filters.district === 'All Districts' || region.district === filters.district;
      const constituencyMatch = filters.constituency === 'All Constituencies' || region.name === filters.constituency;
      return districtMatch && constituencyMatch;
    });
    return list.length > 0 ? list : geoData.regions;
  }, [geoData.regions, filters.district, filters.constituency]);

  const constituencyOptions = useMemo(
    () => ['All Constituencies', ...filteredRegions.map((region) => region.name)],
    [filteredRegions],
  );

  const filteredBooths = useMemo(() => {
    const regionIds = new Set(filteredRegions.map((region) => region.id));
    return geoData.booths.filter((booth) => regionIds.has(booth.constituencyId));
  }, [geoData.booths, filteredRegions]);

  const selectedRegion = useMemo(
    () => filteredRegions.find((region) => region.id === selectedRegionId) ?? filteredRegions[0] ?? geoData.regions[0],
    [filteredRegions, geoData.regions, selectedRegionId],
  );

  const selectedBooth = useMemo(
    () => filteredBooths.find((booth) => booth.id === selectedBoothId) ?? filteredBooths[0] ?? null,
    [filteredBooths, selectedBoothId],
  );

  const boothsInSelectedRegion = useMemo(
    () => filteredBooths.filter((b) => b.constituencyId === selectedRegionId),
    [filteredBooths, selectedRegionId],
  );

  const activeModeMeta = useMemo(() => MAP_MODES.find((m) => m.key === mode) ?? MAP_MODES[0], [mode]);

  const selectMapSection = useCallback((key: HeatmapMode) => {
    setActiveSection(key);
    setMode(key);
  }, []);

  useEffect(() => {
    if (!filteredRegions.some((r) => r.id === selectedRegionId)) {
      const first = filteredRegions[0];
      if (first) {
        setSelectedRegionId(first.id);
      }
    }
  }, [filteredRegions, selectedRegionId]);

  useEffect(() => {
    if (!selectedRegionId) {
      return;
    }
    const boothStillValid =
      selectedBoothId != null &&
      filteredBooths.some((b) => b.id === selectedBoothId && b.constituencyId === selectedRegionId);
    if (boothStillValid) {
      return;
    }
    const boothInRegion = filteredBooths.find((booth) => booth.constituencyId === selectedRegionId);
    setSelectedBoothId(boothInRegion?.id ?? null);
  }, [selectedRegionId, filteredBooths, selectedBoothId]);

  const modeInsightLine = useMemo(() => {
    if (mode === 'constituency-booth') {
      const maxC = filteredRegions.reduce((m, r) => Math.max(m, r.activeComplaints), 0);
      const top = filteredRegions.find((r) => r.activeComplaints === maxC);
      return top
        ? `${t('Most grievances in this view:')} ${t(top.name)} (${top.activeComplaints.toLocaleString()} ${t('indicative reports for your dates.')})`
        : t('Change filters above to compare grievance levels across areas.');
    }
    if (mode === 'sentiment') {
      if (!filteredRegions.length) {
        return '';
      }
      const worst = filteredRegions.reduce(
        (a, r) => (r.negativeSentiment > a.negativeSentiment ? r : a),
        filteredRegions[0],
      );
      return `${t('Most negative tone in this view:')} ${t(worst.name)} (${worst.negativeSentiment}% ${t('negative discussion')} — ${t('main linked issue:')} ${t(worst.sentiment.dominantIssue)}).`;
    }
    if (
      filters.state === 'Delhi' &&
      filters.district === 'All Districts' &&
      filters.constituency === 'All Constituencies'
    ) {
      return t(
        `Constituency colours and dots follow sitting MLAs (${DELHI_ASSEMBLY_META.election}): BJP ${DELHI_ASSEMBLY_META.rulingSeats.bjp} seats, AAP ${DELHI_ASSEMBLY_META.rulingSeats.aap} seats. Always verify on results.eci.gov.in.`,
      );
    }
    const swingers = filteredRegions.filter((r) => partyMargin(r.partyPreference).margin < 4);
    return swingers.length > 0
      ? `${swingers.length} ${t('belt(s) in this filter show a tight modeled margin (under 4 pts) — cross-check with ground reports.')}`
      : t('In this filter, modeled party gaps look wider; keep tracking local issues.');
  }, [filteredRegions, mode, filters.state, filters.district, filters.constituency, t]);

  const briefingFullText = useMemo(() => {
    const lines: string[] = [
      'Delhi area briefing',
      `${filters.state} · ${filters.district} · ${filters.constituency}`,
      `${filters.timeRange} · ${filters.issueTopic}`,
      `Last map tab used for context: ${activeModeMeta.shortLabel}`,
      '',
    ];
    if (modeInsightLine) {
      lines.push(modeInsightLine, '');
    }
    if (selectedRegion) {
      lines.push(`Selected on map: ${selectedRegion.name}`, '');
    }
    lines.push('Alerts:');
    geoData.insights.forEach((insight, i) => lines.push(`${i + 1}. ${insight}`));
    lines.push('', DELHI_ASSEMBLY_META.sourceNote);
    return lines.join('\n');
  }, [activeModeMeta.shortLabel, filters, geoData.insights, modeInsightLine, selectedRegion]);

  const copySituationBrief = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(briefingFullText);
      setCopyFeedback(true);
      window.setTimeout(() => setCopyFeedback(false), 2000);
    } catch {
      setCopyFeedback(false);
    }
  }, [briefingFullText]);

  useEffect(() => {
    const controller = new AbortController();
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

    const loadGeoData = async () => {
      setLoading(true);
      try {
        if (!API_BASE_URL) {
          setGeospatialApiEnabled(false);
          setGeoData(FALLBACK_DELHI);
          return;
        }

        const query = new URLSearchParams({
          state: filters.state,
          district: filters.district,
          constituency: filters.constituency,
          timeRange: filters.timeRange,
          issueTopic: filters.issueTopic,
          mode,
        });

        const response = await fetch(`${API_BASE_URL}/geospatial/intelligence?${query.toString()}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Failed to fetch geospatial intelligence data');
        }

        const payload = (await response.json()) as Partial<GeoPayload>;

        if (payload.regions?.length && payload.booths?.length) {
          setGeospatialApiEnabled(true);
          setGeoData({
            regions: payload.regions,
            booths: payload.booths,
            insights: payload.insights ?? FALLBACK_DELHI.insights,
          });
          return;
        }

        setGeospatialApiEnabled(true);
        setGeoData(FALLBACK_DELHI);
      } catch {
        setGeospatialApiEnabled(false);
        setGeoData(FALLBACK_DELHI);
      } finally {
        setLoading(false);
      }
    };

    loadGeoData();

    return () => {
      controller.abort();
    };
  }, [filters, mode]);

  const renderAnalysisPanel = () => {
    const modeShortRaw = MAP_MODES.find((m) => m.key === mode)?.shortLabel ?? '';
    const modeShort = modeShortRaw ? t(modeShortRaw) : '';

    if (!selectedRegion) {
      return (
        <div className="rounded-2xl border border-dashed border-[var(--gov-border)] bg-[var(--gov-soft)]/30 px-4 py-10 text-center text-sm text-[var(--gov-muted)]">
          {t('Click a constituency on the map.')}
        </div>
      );
    }

    if (mode === 'constituency-booth' && selectedBooth) {
      const riskStyles: Record<RegionData['politicalRisk'], string> = {
        Low: 'bg-emerald-100 text-emerald-800',
        Medium: 'bg-amber-100 text-amber-800',
        High: 'bg-rose-100 text-rose-800',
      };
      return (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[var(--gov-border)] bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-saffron-strong)]">{modeShort}</p>
            <h3 className="mt-1 text-lg font-semibold text-[var(--gov-navy)]">{t(selectedRegion.name)}</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded-md bg-[var(--gov-soft)] px-2 py-0.5 text-xs font-medium text-[var(--gov-text)]">
                {selectedRegion.activeComplaints.toLocaleString()} {t('grievances')}
              </span>
              <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${riskStyles[selectedRegion.politicalRisk]}`}>
                {t('Priority')}: {t(selectedRegion.politicalRisk)}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--gov-text)]">{t(selectedRegion.summaryInsight)}</p>
          </div>

          <div className="rounded-2xl border border-[var(--gov-border)] bg-[var(--gov-bg)]/80 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--gov-navy)]">{t('Booth')} {selectedBooth.boothNumber}</p>
              <p className="text-xs text-[var(--gov-muted)]">
                <span className="capitalize">{t(selectedBooth.intensity)}</span> · {selectedBooth.totalReports} {t('reports')}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedBooth.topIssues.map((issue) => (
                <span key={issue} className="rounded-full border border-[var(--gov-border)] bg-white px-2 py-0.5 text-xs text-[var(--gov-text)]">
                  {t(issue)}
                </span>
              ))}
            </div>
            <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
              <div className="bg-emerald-500" style={{ width: `${selectedBooth.sentiment.positive}%` }} />
              <div className="bg-amber-400" style={{ width: `${selectedBooth.sentiment.neutral}%` }} />
              <div className="bg-rose-600" style={{ width: `${selectedBooth.sentiment.negative}%` }} />
            </div>
            <p className="mt-2 text-xs text-[var(--gov-muted)]">
              {t('Mood')} +{selectedBooth.sentiment.positive}% / ~{selectedBooth.sentiment.neutral}% / −{selectedBooth.sentiment.negative}%
            </p>
            <p className="mt-3 border-t border-[var(--gov-border)] pt-3 text-sm text-[var(--gov-text)]">{t(selectedBooth.summary)}</p>
          </div>
        </div>
      );
    }

    if (mode === 'constituency-booth') {
      const riskStyles: Record<RegionData['politicalRisk'], string> = {
        Low: 'bg-emerald-100 text-emerald-800',
        Medium: 'bg-amber-100 text-amber-800',
        High: 'bg-rose-100 text-rose-800',
      };
      return (
        <div className="rounded-2xl border border-[var(--gov-border)] bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-saffron-strong)]">{modeShort}</p>
          <h3 className="mt-1 text-lg font-semibold text-[var(--gov-navy)]">{t(selectedRegion.name)}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-[var(--gov-soft)] px-2 py-0.5 text-xs font-medium text-[var(--gov-text)]">
              {selectedRegion.activeComplaints.toLocaleString()} {t('grievances')}
            </span>
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${riskStyles[selectedRegion.politicalRisk]}`}>
              {t('Priority')}: {t(selectedRegion.politicalRisk)}
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--gov-text)]">{t(selectedRegion.summaryInsight)}</p>
          <p className="mt-3 text-xs text-[var(--gov-muted)]">
            {boothsInSelectedRegion.length > 0
              ? t('Choose a polling booth above for booth-level detail.')
              : t('No booths in this filter for the selected area.')}
          </p>
        </div>
      );
    }

    if (mode === 'sentiment') {
      const s = selectedRegion.sentiment;
      return (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[var(--gov-border)] bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-saffron-strong)]">{modeShort}</p>
            <h3 className="mt-1 text-lg font-semibold text-[var(--gov-navy)]">{t(selectedRegion.name)}</h3>
            <div className="mt-3 flex flex-wrap items-end gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Negative tone')}</p>
                <p className="text-3xl font-bold tabular-nums text-[var(--gov-navy)]">{selectedRegion.negativeSentiment}%</p>
              </div>
              <p className="max-w-[12rem] pb-1 text-xs leading-snug text-[var(--gov-muted)]">
                {t('Main issue in discussion')}: <span className="font-medium text-[var(--gov-text)]">{t(s.dominantIssue)}</span>
              </p>
            </div>
            <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="bg-emerald-500" style={{ width: `${s.positive}%` }} />
              <div className="bg-amber-400" style={{ width: `${s.neutral}%` }} />
              <div className="bg-rose-600" style={{ width: `${s.negative}%` }} />
            </div>
            <p className="mt-2 text-xs text-[var(--gov-muted)]">
              {t('Positive')} {s.positive}% · {t('Neutral')} {s.neutral}% · {t('Negative')} {s.negative}%
            </p>
            <p className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-rose-700">
              <TrendingDown className="h-4 w-4 shrink-0" />
              {t('Negative share up')} {s.trendDelta} {t('pts vs last week (sample)')}
            </p>
            <div className="mt-4 grid gap-3 border-t border-[var(--gov-border)] pt-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Top issues')}</p>
                <ul className="mt-1.5 space-y-0.5 text-sm text-[var(--gov-text)]">
                  {selectedRegion.topIssues.slice(0, 4).map((item) => (
                    <li key={item}>{t(item)}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Topics')}</p>
                <ul className="mt-1.5 space-y-0.5 text-sm text-[var(--gov-text)]">
                  {s.themes.map((theme) => (
                    <li key={theme}>{t(theme)}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-indigo-50/90 px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-indigo-800">{t('Note for briefing')}</p>
              <p className="mt-1 text-sm text-indigo-950">{t(s.aiInsight)}</p>
            </div>
          </div>
        </div>
      );
    }

    const leadParty = leadingPartyFromShares(selectedRegion.partyPreference);
    const { margin } = partyMargin(selectedRegion.partyPreference);
    const trendParty = selectedRegion.partyPreference.trendParty;

    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-[var(--gov-border)] bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-saffron-strong)]">{modeShort}</p>
              <h3 className="mt-0.5 text-lg font-semibold text-[var(--gov-navy)]">{t(selectedRegion.name)}</h3>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                margin < 5 ? 'bg-amber-100 text-amber-950' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {margin < 5 ? t('Very close (sample)') : t('Clearer lead (sample)')}
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--gov-muted)]">
            {t('Not Election Commission results — confirm locally.')}
          </p>

          <div className="mt-4 border-t border-[var(--gov-border)] pt-4">
            <p className="text-xs text-[var(--gov-muted)]">{t('Ahead in sample')}</p>
            <p className="text-2xl font-bold tracking-tight" style={{ color: PARTY_BRAND[leadParty].fill }}>
              {PARTY_BRAND[leadParty].label}
            </p>
            <p className="text-xs text-[var(--gov-muted)]">{t('Gap to second')}: {margin.toFixed(1)} {t('points')}</p>
          </div>

          <p className="mt-4 text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Support (sample %)')}</p>
          <div className="mt-2 space-y-2">
            {(
              [
                ['BJP', selectedRegion.partyPreference.BJP, PARTY_BRAND.BJP.fill] as const,
                ['AAP', selectedRegion.partyPreference.AAP, PARTY_BRAND.AAP.fill] as const,
                ['INC', selectedRegion.partyPreference.Congress, PARTY_BRAND.Congress.fill] as const,
                ['Others', selectedRegion.partyPreference.Others, PARTY_BRAND.Others.fill] as const,
              ] as const
                ).map(([label, pct, color]) => (
              <div key={label}>
                <div className="mb-0.5 flex justify-between text-xs font-medium text-[var(--gov-text)]">
                  <span>{t(label)}</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--gov-border)] bg-[var(--gov-soft)]/40 p-4">
          <p className="text-xs font-semibold text-[var(--gov-navy)]">{t('Recent shift (sample)')}</p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: PARTY_BRAND[trendParty].fill }}>
            <TrendingUp className="h-4 w-4 shrink-0" />
            {t(PARTY_BRAND[trendParty].label)} +{selectedRegion.partyPreference.trendDelta} {t('pts vs last month')}
          </p>
          <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Linked issues')}</p>
          <ul className="mt-1.5 space-y-0.5 text-sm text-[var(--gov-text)]">
            {selectedRegion.partyPreference.keyIssues.map((issue) => (
              <li key={issue}>{t(issue)}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  const legend = useMemo(() => modeLegend(mode, t), [mode, currentLanguage, t]);

  const sbSelect =
    'mt-1 w-full rounded-xl border border-[var(--gov-border)] bg-white px-3 py-2.5 text-sm text-[var(--gov-text)] shadow-sm outline-none transition focus:border-[var(--gov-navy)]/30 focus:ring-2 focus:ring-[var(--gov-saffron)]/20';

  return (
    <div className="relative h-[calc(100vh-5rem)] overflow-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <InfiniteGrid backgroundOnly />
      </div>
    <section className="relative z-10 mx-auto flex h-full w-full max-w-[1920px] flex-col px-3 py-2 sm:px-3 sm:py-2 lg:px-0 lg:py-0">
      <p className="sr-only" aria-live="polite">
        {copyFeedback ? t('Briefing text copied to clipboard.') : ''}
      </p>

      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row lg:gap-0">
        <motion.aside
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
          className="hidden shrink-0 flex-col border-[var(--gov-border)] bg-white/60 backdrop-blur-xl shadow-[2px_0_28px_-12px_rgba(11,47,91,0.12)] lg:flex lg:w-[19rem] lg:overflow-y-auto lg:border-r"
          aria-label={t('Workspace navigation')}
        >
          <div className="border-b border-[var(--gov-border)] px-5 py-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--gov-muted)]">{t('Delhi overview')}</p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-[var(--gov-navy)]">{t('Choose a screen')}</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--gov-muted)]">
              {t('Three coloured map views for complaints, mood, and political leaning.')}
            </p>
          </div>
          <nav className="flex flex-col gap-1 px-3 py-4">
            <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Map views')}</p>
            {MAP_MODES.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectMapSection(item.key)}
                  className={`group flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition ${
                    active
                      ? 'border-[var(--gov-saffron)]/55 bg-[var(--gov-navy)] text-white shadow-md'
                      : 'border-transparent text-[var(--gov-text)] hover:border-[var(--gov-border)] hover:bg-[var(--gov-soft)]/70'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition ${
                      active ? 'bg-white/15 text-[var(--gov-saffron-light)]' : 'bg-[var(--gov-soft)]/90 text-[var(--gov-navy)]'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 pt-0.5">
                    <span className="flex items-center gap-1 text-sm font-semibold leading-snug">
                      {t(item.shortLabel)}
                      {active ? <ChevronRight className="h-4 w-4 shrink-0 opacity-80" aria-hidden /> : null}
                    </span>
                    <span
                      className={`mt-0.5 block text-[11px] leading-relaxed ${active ? 'text-white/80' : 'text-[var(--gov-muted)]'}`}
                    >
                      {t(item.blurb)}
                    </span>
                  </span>
                </button>
              );
            })}

          </nav>
        </motion.aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:pl-0">
          <div
            className="shrink-0 flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label={t('Workspace navigation')}
          >
            {MAP_MODES.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectMapSection(item.key)}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-left text-xs font-semibold shadow-sm transition ${
                    active
                      ? 'border-[var(--gov-saffron)] bg-[var(--gov-navy)] text-white'
                      : 'border-[var(--gov-border)] bg-white text-[var(--gov-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden />
                  {t(item.shortLabel)}
                </button>
              );
            })}
          </div>
          {activeSection === 'ai-insights' ? (
            <motion.section
              id="ai-geographic-insights"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
              aria-labelledby="ai-insights-section-title"
              className="overflow-hidden rounded-3xl border border-[var(--gov-border)] bg-white/80 backdrop-blur-md shadow-[0_24px_60px_-28px_rgba(11,47,91,0.2)]"
            >
              <div className="relative border-b border-[var(--gov-border)] bg-gradient-to-r from-[var(--gov-navy)] via-[#0f3560] to-[var(--gov-navy)] px-5 py-6 sm:px-8 sm:py-8">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_0%,rgba(251,191,36,0.15),transparent_50%)]" />
                <div className="relative flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
                      <Lightbulb className="h-7 w-7 text-[var(--gov-saffron-light)]" aria-hidden />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/90">{t('Briefing')}</p>
                      <h2
                        id="ai-insights-section-title"
                        className="mt-1 font-serif text-2xl font-semibold tracking-tight text-white sm:text-3xl"
                      >
                        {t('Area summary & alerts')}
                      </h2>
                      <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">
                        {t(
                          `Text below matches your filters and the last map tab you used (${activeModeMeta.shortLabel}). Use copy for notes or slides.`,
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-center backdrop-blur-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-amber-100/90">{t('BJP')}</p>
                      <p className="text-xl font-bold tabular-nums text-white">{DELHI_ASSEMBLY_META.rulingSeats.bjp}</p>
                      <p className="text-[10px] text-white/70">{t('MLAs')}</p>
                    </div>
                    <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-center backdrop-blur-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-sky-200/90">{t('AAP')}</p>
                      <p className="text-xl font-bold tabular-nums text-white">{DELHI_ASSEMBLY_META.rulingSeats.aap}</p>
                      <p className="text-[10px] text-white/70">{t('MLAs')}</p>
                    </div>
                    <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-center backdrop-blur-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-white/80">{t('Seats')}</p>
                      <p className="text-xl font-bold tabular-nums text-white">70</p>
                      <p className="text-[10px] text-white/70">{t(DELHI_ASSEMBLY_META.election)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[var(--gov-bg)]/70 backdrop-blur-sm px-4 py-5 sm:px-8 sm:py-6">
                <div className="relative rounded-2xl border border-[var(--gov-border)] bg-white/80 backdrop-blur-md p-4 shadow-sm sm:p-5">
                  <div className="absolute right-3 top-3 sm:right-4 sm:top-4">
                    <button
                      type="button"
                      onClick={() => void copySituationBrief()}
                      title={copyFeedback ? t('Copied') : t('Copy briefing text')}
                      aria-label={copyFeedback ? t('Copied to clipboard') : t('Copy briefing text')}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--gov-border)] bg-[var(--gov-soft)]/50 text-[var(--gov-navy)] transition hover:bg-[var(--gov-navy)] hover:text-white"
                    >
                      <ClipboardCopy className={`h-4 w-4 ${copyFeedback ? 'text-emerald-600' : ''}`} aria-hidden />
                    </button>
                  </div>
                  <p className="pr-12 text-[10px] font-bold uppercase tracking-wide text-[var(--gov-muted)]">{t('Briefing text')}</p>
                  <pre className="mt-2 max-h-[min(52vh,420px)] overflow-y-auto whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[var(--gov-text)]">
                    {briefingFullText}
                  </pre>
                </div>

                {modeInsightLine ? (
                  <div className="mt-5 rounded-2xl border border-[var(--gov-saffron)]/35 bg-white px-4 py-3 shadow-sm sm:px-5 sm:py-4">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--gov-saffron-strong)]">
                      {t(`From map tab · ${activeModeMeta.shortLabel}`)}
                    </p>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-[var(--gov-text)] sm:text-base">{modeInsightLine}</p>
                  </div>
                ) : null}

                <p className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Alerts')}</p>
                <div className="grid gap-3 md:grid-cols-3">
                  {geoData.insights.map((insight, idx) => (
                    <article
                      key={insight}
                      className="group relative overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-white p-4 shadow-sm transition hover:border-[var(--gov-saffron)]/40 hover:shadow-md"
                    >
                      <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-rose-500 to-amber-500 opacity-90" />
                      <div className="pl-3">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-xs font-bold text-rose-700 ring-1 ring-rose-100">
                          {idx + 1}
                        </span>
                        <p className="mt-3 flex gap-2 text-sm leading-relaxed text-[var(--gov-text)]">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden />
                          {t(insight)}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>

                <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--gov-muted)]">
                  {t(DELHI_ASSEMBLY_META.sourceNote)}
                </p>
              </div>
            </motion.section>
          ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <motion.div
              key={`${activeSection}-${mode}`}
              initial={{ opacity: 0.88, scale: 0.995 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
              className="flex min-h-0 flex-1 flex-col rounded-[1.35rem] bg-gradient-to-br from-[var(--gov-saffron)]/30 via-amber-100/40 to-[var(--gov-navy)]/10 p-1 shadow-[0_20px_50px_-15px_rgba(11,47,91,0.25)] ring-4 ring-[var(--gov-saffron)]/35 ring-offset-2 ring-offset-transparent"
            >
              <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.15rem] border border-white/90 bg-white/80 backdrop-blur-md shadow-sm">
                <div className="flex min-h-0 flex-1 flex-col p-1 sm:p-2">
                  <div className="min-h-0 flex-1 overflow-hidden rounded-xl ring-1 ring-[var(--gov-border)]/40">
                    <DelhiCommandMap
                      apiKey={googleMapsApiKey}
                      heatmapMode={mode}
                      heatmapRegions={filteredRegions}
                      heatmapSelectedRegionId={selectedRegionId}
                      onHeatmapRegionSelect={setSelectedRegionId}
                    />
                  </div>

                  <div className="mt-1 shrink-0 rounded-lg border border-[var(--gov-border)]/70 bg-[var(--gov-soft)]/40 px-3 py-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{legend.title}</p>
                    <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                      {legend.items.map((item) => (
                        <div key={item.label} className="inline-flex items-center gap-2 text-xs text-[var(--gov-text)]">
                          <span className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-black/5" style={{ backgroundColor: item.color }} />
                          {item.label}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </motion.div>
          </div>
          )}
        </div>
      </div>
    </section>
    </div>
  );
};
