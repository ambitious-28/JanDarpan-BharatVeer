import { useState } from 'react';
import { SidebarNavigation } from './SidebarNavigation';
import { OverviewPanel } from './OverviewPanel';
import { LeaderboardPanel } from './LeaderboardPanel';
import { TopIssuesPanel } from './TopIssuesPanel';
import { ReportFormPanel } from './ReportFormPanel';
import { SubmittedReportsPanel } from './SubmittedReportsPanel';
import { AIInsightsPage } from '../AIInsightsPage';

type IssueCategory =
  | 'Water Supply'
  | 'Electricity'
  | 'Unemployment'
  | 'Road Infrastructure'
  | 'Public Transport'
  | 'Healthcare'
  | 'Education'
  | 'Women Safety'
  | 'Garbage Collection'
  | 'Other';

type Severity = 'Low' | 'Medium' | 'High';
type Sentiment = 'Positive' | 'Neutral' | 'Negative';

type CivicReport = {
  id: string;
  reporterName?: string;
  reporterPhotoUrl?: string;
  state: string;
  constituency: string;
  location: string;
  issueCategory: IssueCategory;
  description: string;
  severity: Severity;
  sentiment: Sentiment;
  submittedAt: string;
};

type SubmissionForm = {
  name: string;
  state: string;
  constituency: string;
  area: string;
  issueCategory: IssueCategory;
  description: string;
  severity: Severity;
  photoName: string | null;
};

const ISSUE_OPTIONS: IssueCategory[] = [
  'Water Supply',
  'Electricity',
  'Unemployment',
  'Road Infrastructure',
  'Public Transport',
  'Healthcare',
  'Education',
  'Women Safety',
  'Garbage Collection',
  'Other',
];

const TRENDING_SEARCHES = [
  'Water supply complaints Chandni Chowk',
  'Electricity outage East Delhi',
  'Transport congestion South Delhi',
  'Garbage complaints North East Delhi',
  'Road damage West Delhi',
];

const STATE_CONSTITUENCIES: Record<string, string[]> = {
  Delhi: [
    'Chandni Chowk',
    'New Delhi',
    'South Delhi',
    'East Delhi',
    'North East Delhi',
    'North West Delhi',
    'West Delhi',
    'South East Delhi',
    'Outer Delhi',
  ],
};

const CONSTITUENCY_TO_STATE = Object.entries(STATE_CONSTITUENCIES).reduce<Record<string, string>>((acc, [state, constituencies]) => {
  constituencies.forEach((constituency) => {
    acc[constituency] = state;
  });
  return acc;
}, {});

const DUMMY_AREAS = [
  'Ward 11 Market Zone',
  'Station Road Cluster',
  'Sector 8 Civic Block',
  'Old Town Community Lane',
  'Canal Road Junction',
  'School Circle Extension',
  'Main Bazar Stretch',
  'Green Park Transit Point',
  'Riverfront Access Road',
  'Industrial Link Corridor',
];

const DUMMY_DESCRIPTIONS = [
  'Residents flagged repeated service disruption linked to {query}.',
  'Citizen volunteers reported escalation of {query} during peak hours.',
  'Ground teams observed unresolved complaint clusters connected with {query}.',
  'Multiple households highlighted delayed civic response around {query}.',
  'Local associations requested urgent action to address {query}.',
  'Field calls indicate growing dissatisfaction due to {query}.',
  'Ward-level review marked {query} as a recurring community concern.',
  'On-ground submissions show persistent infrastructure strain from {query}.',
  'Citizen monitors noted repeat incidents and follow-up gaps for {query}.',
  'Neighborhood reports suggest immediate intervention is needed for {query}.',
];

const initialReports: CivicReport[] = [
  {
    id: 'r-001',
    reporterName: 'Rahul Verma',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=12',
    state: 'Delhi',
    constituency: 'Chandni Chowk',
    location: 'Nai Sarak Market Area',
    issueCategory: 'Water Supply',
    description: 'Intermittent tanker supply for 4 days in old market lanes, forcing shops to close washroom access.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-002',
    reporterName: 'Aisha Khan',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=33',
    state: 'Delhi',
    constituency: 'Chandni Chowk',
    location: 'Ballimaran Ward 4',
    issueCategory: 'Garbage Collection',
    description: 'Garbage piling near Fatehpuri crossing for 48 hours with stray dogs around school route.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-003',
    reporterName: 'Sanjay Mehta',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=41',
    state: 'Delhi',
    constituency: 'Chandni Chowk',
    location: 'Chawri Bazar Lane 2',
    issueCategory: 'Public Transport',
    description: 'Last-mile e-rickshaw availability drops after 9 PM causing crowding near metro exit.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-004',
    reporterName: 'Neha Gupta',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=5',
    state: 'Delhi',
    constituency: 'Chandni Chowk',
    location: 'Kucha Mahajani',
    issueCategory: 'Road Infrastructure',
    description: 'Broken paving and exposed drain covers increasing slip incidents in the wholesale lane.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-005',
    reporterName: 'Priya Sharma',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=47',
    state: 'Delhi',
    constituency: 'Chandni Chowk',
    location: 'Daryaganj Main Road',
    issueCategory: 'Women Safety',
    description: 'Dim streetlights and low police visibility near bus stop after market closure.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 42 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-006',
    reporterName: 'Aman Singh',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=21',
    state: 'Delhi',
    constituency: 'New Delhi',
    location: 'Connaught Place Inner Circle',
    issueCategory: 'Public Transport',
    description: 'Peak-hour bus headway increased to 35-40 minutes on radial routes around CP.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-007',
    reporterName: 'Kavita Rao',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=52',
    state: 'Delhi',
    constituency: 'New Delhi',
    location: 'Lodhi Colony Block C',
    issueCategory: 'Women Safety',
    description: 'Streetlight outages on Lodhi Garden stretch between 8 PM and 10 PM over the last week.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-008',
    reporterName: 'Rohit Malhotra',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=15',
    state: 'Delhi',
    constituency: 'New Delhi',
    location: 'Gole Market Circle',
    issueCategory: 'Road Infrastructure',
    description: 'Road resurfacing completed but lane markings missing, causing near-miss traffic conflicts.',
    severity: 'Low',
    sentiment: 'Neutral',
    submittedAt: new Date(Date.now() - 21 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-009',
    reporterName: 'Meera Iyer',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=27',
    state: 'Delhi',
    constituency: 'New Delhi',
    location: 'Mandir Marg Zone',
    issueCategory: 'Healthcare',
    description: 'Dispensary token system improved this week and queue times dropped below 20 minutes.',
    severity: 'Low',
    sentiment: 'Positive',
    submittedAt: new Date(Date.now() - 34 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-010',
    reporterName: 'Deepak Arora',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=39',
    state: 'Delhi',
    constituency: 'South Delhi',
    location: 'Saket J Block Market',
    issueCategory: 'Road Infrastructure',
    description: 'Large pothole cluster near PVR junction slowing traffic and triggering two-wheeler skids.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-011',
    reporterName: 'Anjali Sethi',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=49',
    state: 'Delhi',
    constituency: 'South Delhi',
    location: 'Mehrauli Heritage Zone',
    issueCategory: 'Water Supply',
    description: 'Morning water supply reduced to 30 minutes in two colonies for 5 consecutive days.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 11 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-012',
    reporterName: 'Harish Nanda',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=8',
    state: 'Delhi',
    constituency: 'South Delhi',
    location: 'Kalkaji Transit Point',
    issueCategory: 'Public Transport',
    description: 'Metro feeder frequency improved during evening peak; commuters reported shorter waits.',
    severity: 'Low',
    sentiment: 'Positive',
    submittedAt: new Date(Date.now() - 40 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-013',
    reporterName: 'Pooja Chawla',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=57',
    state: 'Delhi',
    constituency: 'East Delhi',
    location: 'Preet Vihar D Block',
    issueCategory: 'Electricity',
    description: 'Daily evening power cuts between 6 PM and 9 PM impacting homes and retail shops.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-014',
    reporterName: 'Farhan Ali',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=18',
    state: 'Delhi',
    constituency: 'East Delhi',
    location: 'Patparganj Industrial Area',
    issueCategory: 'Unemployment',
    description: 'Contract unit closures in the industrial belt have reduced daily-wage opportunities this month.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 17 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-015',
    reporterName: 'Ishita Bansal',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=44',
    state: 'Delhi',
    constituency: 'East Delhi',
    location: 'Laxmi Nagar Ward 12',
    issueCategory: 'Garbage Collection',
    description: 'Secondary lane garbage points not cleared for two days after market closure rush.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 29 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-016',
    reporterName: 'Varun Kaul',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=24',
    state: 'Delhi',
    constituency: 'East Delhi',
    location: 'Mayur Vihar Phase 1',
    issueCategory: 'Road Infrastructure',
    description: 'Rainwater drainage repair completed; commuters report smoother movement at underpass.',
    severity: 'Low',
    sentiment: 'Neutral',
    submittedAt: new Date(Date.now() - 52 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-017',
    reporterName: 'Nazia Parveen',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=61',
    state: 'Delhi',
    constituency: 'North East Delhi',
    location: 'Seelampur Ward 8',
    issueCategory: 'Healthcare',
    description: 'Primary dispensary closed for renovation; nearest alternative is over 3 km for senior citizens.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-018',
    reporterName: 'Mohit Dahiya',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=6',
    state: 'Delhi',
    constituency: 'North East Delhi',
    location: 'Mustafabad Main Road',
    issueCategory: 'Garbage Collection',
    description: 'Open dump along main road emitting foul odour near residential blocks and a coaching center.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 13 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-019',
    reporterName: 'Ritu Saxena',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=56',
    state: 'Delhi',
    constituency: 'North East Delhi',
    location: 'Yamuna Vihar C-Block',
    issueCategory: 'Women Safety',
    description: 'Dark stretches near park boundary and delayed PCR response reported on two evenings.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 19 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-020',
    reporterName: 'Arif Qureshi',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=26',
    state: 'Delhi',
    constituency: 'North East Delhi',
    location: 'Karawal Nagar Road',
    issueCategory: 'Road Infrastructure',
    description: 'Unfinished trench filling after pipeline work causing bottlenecks during school hours.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 33 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-021',
    reporterName: 'Seema Dutt',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=31',
    state: 'Delhi',
    constituency: 'North East Delhi',
    location: 'Bhajanpura Service Lane',
    issueCategory: 'Public Transport',
    description: 'Bus bay relocation improved traffic flow but stop signage is still missing.',
    severity: 'Low',
    sentiment: 'Neutral',
    submittedAt: new Date(Date.now() - 58 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-022',
    reporterName: 'Ramesh Rawat',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=14',
    state: 'Delhi',
    constituency: 'North West Delhi',
    location: 'Rohini Sector 16',
    issueCategory: 'Road Infrastructure',
    description: 'Recurring waterlogging on service road despite recent drain desilting work.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-023',
    reporterName: 'Kiran Lata',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=36',
    state: 'Delhi',
    constituency: 'North West Delhi',
    location: 'Narela Industrial Belt',
    issueCategory: 'Public Transport',
    description: 'No direct feeder bus to nearest metro station, increasing commute costs for shift workers.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-024',
    reporterName: 'Sourabh Jain',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=11',
    state: 'Delhi',
    constituency: 'North West Delhi',
    location: 'Bawana JJ Cluster',
    issueCategory: 'Water Supply',
    description: 'Evening pressure drops in shared standpost lines causing supply disputes between blocks.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 49 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-025',
    reporterName: 'Nidhi Kapoor',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=53',
    state: 'Delhi',
    constituency: 'West Delhi',
    location: 'Rajouri Garden Market',
    issueCategory: 'Electricity',
    description: 'Overloaded transformer sparking near market entry creates repeated shutdowns in evening hours.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-026',
    reporterName: 'Anwar Siddiqui',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=22',
    state: 'Delhi',
    constituency: 'West Delhi',
    location: 'Tilak Nagar C Block',
    issueCategory: 'Education',
    description: 'School roof leakage has made two classrooms unusable during morning sessions.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 27 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-027',
    reporterName: 'Komal Batra',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=43',
    state: 'Delhi',
    constituency: 'West Delhi',
    location: 'Janakpuri District Center',
    issueCategory: 'Public Transport',
    description: 'Feeder bus punctuality improved on two routes after depot timetable correction.',
    severity: 'Low',
    sentiment: 'Positive',
    submittedAt: new Date(Date.now() - 43 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-028',
    reporterName: 'Yash Khanna',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=2',
    state: 'Delhi',
    constituency: 'West Delhi',
    location: 'Moti Nagar Main Road',
    issueCategory: 'Road Infrastructure',
    description: 'Road patchwork deteriorated within a week, causing recurring traffic diversion near flyover.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 60 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-029',
    reporterName: 'Firoza Begum',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=54',
    state: 'Delhi',
    constituency: 'South East Delhi',
    location: 'Okhla Phase II',
    issueCategory: 'Garbage Collection',
    description: 'Uncleared waste at industrial edge attracting rodents near labor housing clusters.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-030',
    reporterName: 'Tarun Bhardwaj',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=19',
    state: 'Delhi',
    constituency: 'South East Delhi',
    location: 'Jasola Vihar Pocket 9',
    issueCategory: 'Water Supply',
    description: 'Low-pressure supply in upper-floor apartments during morning cycle for 6 consecutive days.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 28 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-031',
    reporterName: 'Divya Nair',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=58',
    state: 'Delhi',
    constituency: 'South East Delhi',
    location: 'Sarita Vihar Block H',
    issueCategory: 'Healthcare',
    description: 'Mohalla clinic reopened with extended timings, reducing queue time in evening slots.',
    severity: 'Low',
    sentiment: 'Positive',
    submittedAt: new Date(Date.now() - 55 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-032',
    reporterName: 'Rajeev Bhat',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=7',
    state: 'Delhi',
    constituency: 'Outer Delhi',
    location: 'Najafgarh Peripheral Road',
    issueCategory: 'Road Infrastructure',
    description: 'Pothole stretch and broken shoulder causing bus slowdowns on school routes.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 16 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-033',
    reporterName: 'Bhavna Tyagi',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=45',
    state: 'Delhi',
    constituency: 'Outer Delhi',
    location: 'Baprola Village Cluster',
    issueCategory: 'Water Supply',
    description: 'Borewell maintenance completed; tanker dependency reduced in two village pockets.',
    severity: 'Low',
    sentiment: 'Neutral',
    submittedAt: new Date(Date.now() - 63 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-034',
    reporterName: 'Aditya Tomar',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=28',
    state: 'Delhi',
    constituency: 'South East Delhi',
    location: 'Jamia Nagar Block F',
    issueCategory: 'Public Transport',
    description: 'Bus queues extending beyond stop during office hours due to reduced bus frequency.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-035',
    reporterName: 'Sakshi Bedi',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=59',
    state: 'Delhi',
    constituency: 'West Delhi',
    location: 'Punjabi Bagh Extension',
    issueCategory: 'Road Infrastructure',
    description: 'Damaged median reflectors causing visibility concerns after dark near flyover approach.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-036',
    reporterName: 'Imran Husain',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=9',
    state: 'Delhi',
    constituency: 'North East Delhi',
    location: 'Welcome Colony Gate 2',
    issueCategory: 'Water Supply',
    description: 'Residents reporting delayed morning line pressure and uneven supply between lanes.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-037',
    reporterName: 'Leena Chatterjee',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=62',
    state: 'Delhi',
    constituency: 'New Delhi',
    location: 'Mandi House Circle',
    issueCategory: 'Women Safety',
    description: 'Street patrol presence reduced in late evenings around under-lit stretches.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-038',
    reporterName: 'Gaurav Bansal',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=3',
    state: 'Delhi',
    constituency: 'North West Delhi',
    location: 'Rithala Market Road',
    issueCategory: 'Electricity',
    description: 'Transformer tripping reported repeatedly during peak evening load.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 31 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-039',
    reporterName: 'Mansi Kohli',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=64',
    state: 'Delhi',
    constituency: 'East Delhi',
    location: 'IP Extension Block B',
    issueCategory: 'Healthcare',
    description: 'Long waiting queues at local clinic despite token rollout on weekdays.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-040',
    reporterName: 'Pratap Yadav',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=4',
    state: 'Delhi',
    constituency: 'Outer Delhi',
    location: 'Mundka Village Lane 4',
    issueCategory: 'Garbage Collection',
    description: 'Waste pickup missing alternate days leading to spillovers near entry road.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 45 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-041',
    reporterName: 'Saloni Ahuja',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=66',
    state: 'Delhi',
    constituency: 'South Delhi',
    location: 'Defence Colony Ring Road',
    issueCategory: 'Public Transport',
    description: 'Bus shelter digital boards non-functional causing uncertainty in wait times.',
    severity: 'Low',
    sentiment: 'Neutral',
    submittedAt: new Date(Date.now() - 51 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-042',
    reporterName: 'Kabir Anand',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=10',
    state: 'Delhi',
    constituency: 'Chandni Chowk',
    location: 'Khari Baoli Lane 6',
    issueCategory: 'Road Infrastructure',
    description: 'Broken stone paving and slippery patches disrupting pedestrian movement.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 59 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-043',
    reporterName: 'Tasneem Ara',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=60',
    state: 'Delhi',
    constituency: 'South East Delhi',
    location: 'Govindpuri Transit Pocket',
    issueCategory: 'Unemployment',
    description: 'Daily wage work opportunities have dropped sharply in nearby sites this fortnight.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 66 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-044',
    reporterName: 'Nikhil Vora',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=1',
    state: 'Delhi',
    constituency: 'West Delhi',
    location: 'Subhash Nagar School Zone',
    issueCategory: 'Education',
    description: 'Classroom fan failures and weak ventilation affecting student comfort.',
    severity: 'Medium',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r-045',
    reporterName: 'Aditi Talwar',
    reporterPhotoUrl: 'https://i.pravatar.cc/100?img=63',
    state: 'Delhi',
    constituency: 'East Delhi',
    location: 'Shakarpur Community Park',
    issueCategory: 'Women Safety',
    description: 'Park lighting and CCTV blind spots reported by evening walkers.',
    severity: 'High',
    sentiment: 'Negative',
    submittedAt: new Date(Date.now() - 79 * 60 * 60 * 1000).toISOString(),
  },
];

const defaultForm: SubmissionForm = {
  name: '',
  state: 'Delhi',
  constituency: 'Chandni Chowk',
  area: '',
  issueCategory: 'Water Supply',
  description: '',
  severity: 'Medium',
  photoName: null,
};

function relativeTime(isoDate: string) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
  if (mins < 60) {
    return `${mins} minutes ago`;
  }
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) {
    return `${hrs} hours ago`;
  }
  const days = Math.floor(hrs / 24);
  return `${days} days ago`;
}

function withinDays(isoDate: string, days: number) {
  const diff = Date.now() - new Date(isoDate).getTime();
  return diff <= days * 24 * 60 * 60 * 1000;
}

function trendDirection(recent: number, previous: number) {
  if (previous === 0 && recent > 0) {
    return 'Increasing';
  }
  if (recent > previous) {
    return 'Increasing';
  }
  if (recent < previous) {
    return 'Declining';
  }
  return 'Stable';
}



// Export types for use in other components
export type { CivicReport, SubmissionForm, IssueCategory, Severity, Sentiment };

export const FieldFeedbackIntelligencePage = () => {
  const [reports, setReports] = useState<CivicReport[]>(initialReports);
  const [activeSection, setActiveSection] = useState<'overview' | 'leaderboard' | 'issues' | 'insights' | 'report' | 'submissions'>('overview');
  const [selectedConstituency, setSelectedConstituency] = useState<string | undefined>();

  const handleReportSubmit = (newReport: CivicReport) => {
    setReports((prev) => [newReport, ...prev]);
  };

  return (
    <div className="flex w-full h-[calc(100vh-5rem)] overflow-hidden">
      <SidebarNavigation
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 overflow-hidden">
        <div
          className={
            activeSection === 'overview'
              ? 'w-full h-full'
              : 'w-full h-full overflow-y-auto'
          }
        >
          {activeSection === 'overview' && (
            <OverviewPanel reports={reports} selectedConstituency={selectedConstituency} />
          )}

          {activeSection === 'leaderboard' && (
            <LeaderboardPanel reports={reports} />
          )}

          {activeSection === 'issues' && (
            <TopIssuesPanel reports={reports} />
          )}

          {activeSection === 'insights' && (
            <AIInsightsPage />
          )}

          {activeSection === 'report' && (
            <ReportFormPanel onSubmit={handleReportSubmit} />
          )}

          {activeSection === 'submissions' && (
            <div
              className="h-full w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8"
              style={{
                background: `
                  radial-gradient(circle at 20% 30%, rgba(251,146,60,0.15), transparent 40%),
                  radial-gradient(circle at 50% 60%, rgba(134,239,172,0.15), transparent 45%),
                  radial-gradient(circle at 80% 30%, rgba(103,232,249,0.15), transparent 40%),
                  #f8fafc
                `,
                backdropFilter: 'blur(40px)',
              }}
            >
              <TopIssuesPanel reports={reports} compact hideHeader />
              <SubmittedReportsPanel reports={reports} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
