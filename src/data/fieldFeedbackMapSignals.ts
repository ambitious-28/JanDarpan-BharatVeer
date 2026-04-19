export type FieldFeedbackRiskBand = 'Low' | 'Medium' | 'High';

export type FieldFeedbackMapSignal = {
  mapComplaints: number;
  negativeSentiment: number;
  risk: FieldFeedbackRiskBand;
  trendDelta: number;
  topIssues: string[];
  summaryInsight: string;
};

/**
 * Regional pressure signals aligned with the Heatmaps Command Center fallback data.
 * This keeps leaderboard ordering realistic and consistent with map-highlighted areas.
 */
export const FIELD_FEEDBACK_MAP_SIGNALS: Record<string, FieldFeedbackMapSignal> = {
  'Chandni Chowk': {
    mapComplaints: 338,
    negativeSentiment: 33,
    risk: 'Low',
    trendDelta: 3,
    topIssues: ['Public Transport', 'Road Infrastructure', 'Women Safety'],
    summaryInsight: 'Market traffic bottlenecks and parking spillover keep central lanes under recurring pressure.',
  },
  'New Delhi': {
    mapComplaints: 384,
    negativeSentiment: 34,
    risk: 'Low',
    trendDelta: 3,
    topIssues: ['Public Transport', 'Women Safety', 'Road Infrastructure'],
    summaryInsight: 'Transport delay concerns persist, with comparatively stable mood in office and institutional pockets.',
  },
  'South Delhi': {
    mapComplaints: 428,
    negativeSentiment: 39,
    risk: 'Medium',
    trendDelta: 9,
    topIssues: ['Road Infrastructure', 'Water Supply', 'Public Transport'],
    summaryInsight: 'Commuter congestion and water-reliability complaints are driving sustained grievance intensity.',
  },
  'East Delhi': {
    mapComplaints: 471,
    negativeSentiment: 46,
    risk: 'High',
    trendDelta: 11,
    topIssues: ['Electricity', 'Unemployment', 'Road Infrastructure'],
    summaryInsight: 'Power reliability and livelihood stress are reinforcing negative local narratives.',
  },
  'North East Delhi': {
    mapComplaints: 689,
    negativeSentiment: 52,
    risk: 'High',
    trendDelta: 12,
    topIssues: ['Electricity', 'Garbage Collection', 'Women Safety'],
    summaryInsight: 'Utilities and sanitation complaints remain concentrated across dense ward clusters.',
  },
  'North West Delhi': {
    mapComplaints: 534,
    negativeSentiment: 41,
    risk: 'Medium',
    trendDelta: 6,
    topIssues: ['Road Infrastructure', 'Public Transport', 'Water Supply'],
    summaryInsight: 'Road upkeep and feeder-route gaps continue to produce repeated complaint spikes.',
  },
  'West Delhi': {
    mapComplaints: 452,
    negativeSentiment: 38,
    risk: 'Medium',
    trendDelta: 5,
    topIssues: ['Electricity', 'Education', 'Public Transport'],
    summaryInsight: 'Transformer load and school-infra concerns remain the dominant civic stressors.',
  },
  'South East Delhi': {
    mapComplaints: 389,
    negativeSentiment: 35,
    risk: 'Low',
    trendDelta: 4,
    topIssues: ['Garbage Collection', 'Water Supply', 'Healthcare'],
    summaryInsight: 'Sanitation backlog remains visible, with partial sentiment recovery around healthcare access.',
  },
  'South West Delhi': {
    mapComplaints: 401,
    negativeSentiment: 37,
    risk: 'Medium',
    trendDelta: 5,
    topIssues: ['Water Supply', 'Road Infrastructure', 'Public Transport'],
    summaryInsight: 'Tanker delays and feeder-road wear continue to impact peri-urban neighborhoods.',
  },
  'Outer Delhi': {
    mapComplaints: 318,
    negativeSentiment: 31,
    risk: 'Low',
    trendDelta: 2,
    topIssues: ['Road Infrastructure', 'Water Supply', 'Public Transport'],
    summaryInsight: 'Peripheral infrastructure complaints persist but remain manageable with targeted interventions.',
  },
};

