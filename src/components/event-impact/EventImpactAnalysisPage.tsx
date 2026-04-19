import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Minus,
} from 'lucide-react';
import { AlertCircle, Newspaper, Youtube, Twitter, Instagram } from 'lucide-react';
import { EventImpactSidebarNavigation, type EventImpactSection } from './EventImpactSidebarNavigation';
import { useLanguage } from '../../i18n/LanguageContext';
import CACHED_TOPIC_DELHI from '@/data/cache/topic-search-delhi.json';
import CACHED_TOPIC_WATER from '@/data/cache/topic-search-water.json';
import CACHED_TOPIC_BJP_RALLY from '@/data/cache/topic-search-bjp-rally.json';

const TOPIC_CACHE: Record<string, any> = {
  'delhi politics': CACHED_TOPIC_DELHI,
  'delhi': CACHED_TOPIC_DELHI,
  'water crisis': CACHED_TOPIC_WATER,
  'water': CACHED_TOPIC_WATER,
  'bjp rally': CACHED_TOPIC_BJP_RALLY,
  'rally': CACHED_TOPIC_BJP_RALLY,
  'bjp': CACHED_TOPIC_BJP_RALLY,
};

const RECENT_DELHI_EVENTS = [
  {
    id: 'jantar-mantar-rally',
    label: 'Jantar Mantar AAP Rally',
    query: 'Jantar Mantar rally Kejriwal',
    eventDate: '2026-03-01',
  },
  {
    id: 'delhi-budget-2026',
    label: 'Delhi Budget 2026 Green Budget',
    query: 'Delhi Budget Green Budget',
    eventDate: '2026-03-24',
  },
  {
    id: 'mla-suspension-boycott',
    label: 'AAP Boycott Over MLA Suspensions',
    query: 'Delhi Assembly AAP suspension boycott',
    eventDate: '2026-03-23',
  },
  {
    id: 'yamuna-desilting',
    label: 'Yamuna Najafgarh Desilting Drive',
    query: 'Yamuna Najafgarh desilting',
    eventDate: '2026-03-04',
  },
  {
    id: 'ev-policy-2',
    label: 'Delhi EV Policy 2.0 Debate',
    query: 'Delhi EV Policy hybrid tax waiver',
    eventDate: '2026-03-17',
  },
  {
    id: 'power-tariff-hike',
    label: 'Delhi Power Tariff Hike Debate',
    query: 'Delhi power tariff hike discom',
    eventDate: '2026-03-23',
  },
] as const;

// Emotion type
type EmotionData = {
  emotion: string;
  percentage: number;
  count: number;
};

type PeriodEvidenceProof = {
  text: string;
  sentiment: string;
  source: string;
  date: string;
};

type PeriodEvidenceData = {
  mentionCount: number;
  sentiment: { positive: number; neutral: number; negative: number };
  sourceBreakdown: { news: number; youtube: number; twitter: number; instagram: number };
  proofs: PeriodEvidenceProof[];
};

// Dynamic report type from API
type DynamicReport = {
  score: number;
  scoreLabel: string;
  before: { positive: number; neutral: number; negative: number };
  after: { positive: number; neutral: number; negative: number };
  earlierEvidence: PeriodEvidenceData;
  recentEvidence: PeriodEvidenceData;
  publicReactions: Array<{
    sentiment: 'positive' | 'neutral' | 'negative';
    text: string;
    source?: 'news' | 'youtube' | 'twitter' | 'instagram' | string;
    url?: string | null;
  }>;
  aiInsight: string;
  expectedRecovery: number;
  confidence: number;
  totalMatches: number;
  emotions: EmotionData[];
  dominantEmotion: string;
  sourceBreakdown: { news: number; youtube: number; twitter?: number; instagram?: number };
  keyTakeaways: string[];
  recommendations: string[];
  riskLevel: 'low' | 'medium' | 'high';
};

function formatEvidenceDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

function PeriodEvidencePanel({
  title,
  subtitle,
  evidence,
}: {
  title: string;
  subtitle?: string;
  evidence: PeriodEvidenceData;
}) {
  const { t } = useLanguage();
  const sentimentRows = [
    { key: 'negative', emoji: '😞', label: 'Negative', color: '#dc2626', pct: evidence.sentiment.negative },
    { key: 'neutral', emoji: '😐', label: 'Neutral', color: '#64748b', pct: evidence.sentiment.neutral },
    { key: 'positive', emoji: '🙂', label: 'Positive', color: '#16a34a', pct: evidence.sentiment.positive },
  ] as const;

  const sb = evidence.sourceBreakdown;

  const SourceIcon = ({ source }: { source: 'news' | 'youtube' | 'twitter' | 'instagram' }) => {
    if (source === 'news') return <Newspaper className="h-3.5 w-3.5 text-slate-500" />;
    if (source === 'youtube') return <Youtube className="h-3.5 w-3.5 text-red-600" />;
    if (source === 'twitter') return <Twitter className="h-3.5 w-3.5 text-sky-500" />;
    return <Instagram className="h-3.5 w-3.5 text-pink-600" />;
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.06 }}
      className="ei-card flex h-full flex-col rounded-2xl p-4 lg:p-5"
    >
      <h2 className="ei-section-title text-lg font-semibold text-[var(--gov-navy)]">{t(title)}</h2>
      {subtitle?.trim() ? <p className="mt-1 text-xs text-[var(--gov-muted)]">{t(subtitle)}</p> : null}

      <p className="mt-3 text-sm font-semibold text-[var(--gov-text)]">
        <span className="text-[var(--gov-muted)] font-normal">{t('Mentions:')}</span>{' '}
        {evidence.mentionCount}
      </p>

      <div className="mt-3 rounded-xl border border-[var(--gov-border)] bg-white/80 p-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Sentiment Meter')}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {sentimentRows.map((row, idx) => (
            <div key={row.key} className="rounded-lg border border-slate-200/80 bg-slate-50/55 px-2 py-2 text-center">
              <motion.span
                className="inline-block text-xl leading-none"
                aria-hidden
                animate={{ y: [0, -3, 0], rotate: [0, -4, 4, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, delay: idx * 0.2, ease: 'easeInOut' }}
              >
                {row.emoji}
              </motion.span>
              <p className="mt-1 text-[11px] font-semibold" style={{ color: row.color }}>{t(row.label)}</p>
              <p className="mt-0.5 text-xs font-bold text-[var(--gov-text)]">{row.pct}%</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-[var(--gov-border)] bg-[var(--gov-bg)] px-3 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Sources')}</p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--gov-text)]">
          <span className="inline-flex items-center gap-1">
            <SourceIcon source="news" /> {sb.news}
          </span>
          <span className="inline-flex items-center gap-1">
            <SourceIcon source="youtube" /> {sb.youtube}
          </span>
          <span className="inline-flex items-center gap-1">
            <SourceIcon source="twitter" /> {sb.twitter}
          </span>
          <span className="inline-flex items-center gap-1">
            <SourceIcon source="instagram" /> {sb.instagram}
          </span>
        </div>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Proof snippets')}</p>
        <div className="no-scrollbar mt-2 max-h-[280px] flex-1 space-y-2 overflow-y-auto pr-1">
          {evidence.proofs.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--gov-muted)]">{t('No snippets in this window.')}</p>
          ) : (
            evidence.proofs.map((p, idx) => {
              const s = p.sentiment === 'positive' ? 'positive' : p.sentiment === 'negative' ? 'negative' : 'neutral';
              const border =
                s === 'positive' ? '#bbf7d0' : s === 'negative' ? '#fecaca' : '#e2e8f0';
              const labelColor = s === 'positive' ? '#16a34a' : s === 'negative' ? '#dc2626' : '#64748b';
              return (
                <div
                  key={`${idx}-${p.text.slice(0, 24)}`}
                  className="rounded-lg border bg-white p-2.5"
                  style={{ borderColor: border }}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase" style={{ color: labelColor }}>
                      {t(s)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-slate-600">
                      {p.source === 'news' && <Newspaper className="mr-0.5 h-3 w-3" />}
                      {p.source === 'youtube' && <Youtube className="mr-0.5 h-3 w-3 text-red-600" />}
                      {p.source === 'twitter' && <Twitter className="mr-0.5 h-3 w-3 text-sky-500" />}
                      {p.source === 'instagram' && <Instagram className="mr-0.5 h-3 w-3 text-pink-600" />}
                      {t(p.source)}
                    </span>
                    <span className="text-[10px] text-[var(--gov-muted)]">{formatEvidenceDate(p.date)}</span>
                  </div>
                  <p className="text-[12px] leading-snug text-[var(--gov-text)]">&ldquo;{t(p.text)}&rdquo;</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </motion.section>
  );
}

function mapApiEvidence(
  raw:
    | {
        mention_count?: number;
        sentiment?: { positive: number; neutral: number; negative: number };
        source_breakdown?: Partial<PeriodEvidenceData['sourceBreakdown']>;
        proofs?: PeriodEvidenceProof[];
      }
    | undefined,
  fallbackSentiment: { positive: number; neutral: number; negative: number },
): PeriodEvidenceData {
  if (!raw) {
    return {
      mentionCount: 0,
      sentiment: fallbackSentiment,
      sourceBreakdown: { news: 0, youtube: 0, twitter: 0, instagram: 0 },
      proofs: [],
    };
  }
  return {
    mentionCount: raw.mention_count ?? 0,
    sentiment: raw.sentiment ?? fallbackSentiment,
    sourceBreakdown: {
      news: raw.source_breakdown?.news ?? 0,
      youtube: raw.source_breakdown?.youtube ?? 0,
      twitter: raw.source_breakdown?.twitter ?? 0,
      instagram: raw.source_breakdown?.instagram ?? 0,
    },
    proofs: raw.proofs ?? [],
  };
}

const SCORE_MIN = 0;
const SCORE_MAX = 900;

const SCORE_SEGMENTS = [
  { key: 'negative', label: 'NEGATIVE', min: 0, max: 300, color: '#dc2626' },
  { key: 'neutral', label: 'NEUTRAL', min: 300, max: 600, color: '#f59e0b' },
  { key: 'positive', label: 'POSITIVE', min: 600, max: 900, color: '#16a34a' },
];

type SegmentKey = (typeof SCORE_SEGMENTS)[number]['key'];

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function gaugeAngleFromScore(score: number) {
  const normalized = (clamp(score, SCORE_MIN, SCORE_MAX) - SCORE_MIN) / (SCORE_MAX - SCORE_MIN);
  return -90 + normalized * 180;
}

function scoreToGaugeAngle(score: number) {
  const normalized = (clamp(score, SCORE_MIN, SCORE_MAX) - SCORE_MIN) / (SCORE_MAX - SCORE_MIN);
  return 180 - normalized * 180;
}

function easeOutBack(t: number, overshoot = 0.85) {
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + overshoot * Math.pow(t - 1, 2);
}

function segmentForScore(score: number): SegmentKey {
  const bounded = clamp(score, SCORE_MIN, SCORE_MAX);
  const hit = SCORE_SEGMENTS.find((segment) => bounded >= segment.min && bounded <= segment.max);
  return hit?.key ?? 'poor';
}

function polarPoint(cx: number, cy: number, radius: number, angle: number) {
  const rad = (Math.PI / 180) * angle;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy - radius * Math.sin(rad),
  };
}

function donutSegmentPath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number,
) {
  const outerStart = polarPoint(cx, cy, outerRadius, startAngle);
  const outerEnd = polarPoint(cx, cy, outerRadius, endAngle);
  const innerEnd = polarPoint(cx, cy, innerRadius, endAngle);
  const innerStart = polarPoint(cx, cy, innerRadius, startAngle);
  const largeArc = Math.abs(startAngle - endAngle) > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

function SkeletonCard() {
  return (
    <div className="ei-skeleton animate-pulse rounded-2xl p-5">
      <div className="h-4 w-36 rounded bg-[var(--gov-soft)]" />
      <div className="mt-4 h-40 rounded-xl bg-[var(--gov-soft)]" />
    </div>
  );
}

export const EventImpactAnalysisPage = () => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);
  const [needleAngle, setNeedleAngle] = useState(-90);
  const [activeSegmentKey, setActiveSegmentKey] = useState<SegmentKey | null>(null);
  const [gaugeVisible, setGaugeVisible] = useState(false);
  const gaugeCardRef = useRef<HTMLElement | null>(null);

  // Dynamic API data
  const [dynamicReport, setDynamicReport] = useState<DynamicReport | null>(null);
  const [noResults, setNoResults] = useState(false);
  /** Event query is mandatory before any sentiment analysis is shown. */
  const [eventQueryRequired, setEventQueryRequired] = useState(true);
  const [activeSection, setActiveSection] = useState<EventImpactSection>('search');

  // Fetch event sentiment from API based on one event query.
  const fetchEventData = async (query?: string) => {
    setGaugeVisible(false);
    const eventQuery = query?.trim() || '';

    if (!eventQuery) {
      setLoading(false);
      setEventQueryRequired(true);
      setNoResults(false);
      setDynamicReport(null);
      return;
    }

    setEventQueryRequired(false);
    setLoading(true);
    setNoResults(false);

    try {
      const response = await fetch(
        `http://localhost:3002/api/sentiment/topic-search?q=${encodeURIComponent(eventQuery)}&period=30d`
      );
      const data = await response.json();

      if (data.success && data.total_matches > 0) {
        const beforePct = data.sentiment_before ?? { positive: 0, neutral: 0, negative: 0 };
        const afterPct = data.sentiment_after ?? { positive: 0, neutral: 0, negative: 0 };
        setDynamicReport({
          score: data.sentiment_score,
          scoreLabel: data.score_label,
          before: beforePct,
          after: afterPct,
          earlierEvidence: mapApiEvidence(data.earlier_evidence, beforePct),
          recentEvidence: mapApiEvidence(data.recent_evidence, afterPct),
          publicReactions: (data.public_reactions || []).map((reaction: {
            sentiment?: string;
            text?: string;
            source?: string;
            source_url?: string | null;
          }) => ({
            sentiment: (reaction.sentiment || 'neutral') as 'positive' | 'neutral' | 'negative',
            text: reaction.text || '',
            source: reaction.source || 'news',
            url: reaction.source_url || null,
          })),
          aiInsight:
            data.ai_insight?.text ||
            `Analysis of "${eventQuery}" shows ${data.sentiment_breakdown?.positive > 40 ? 'positive' : data.sentiment_breakdown?.negative > 40 ? 'negative' : 'mixed'} public sentiment across ${data.total_matches} mentions.`,
          expectedRecovery: data.ai_insight?.expected_recovery || 7,
          confidence: data.ai_insight?.confidence || 70,
          totalMatches: data.total_matches,
          emotions: data.emotions || [],
          dominantEmotion: data.dominant_emotion || 'neutral',
          sourceBreakdown: data.source_breakdown || { news: 0, youtube: 0 },
          keyTakeaways: data.ai_insight?.key_takeaways || [],
          recommendations: data.ai_insight?.recommendations || [],
          riskLevel: data.ai_insight?.risk_level || 'medium'
        });
        setNoResults(false);
        setActiveSection('score');
        // Trigger gauge animation
        setTimeout(() => setGaugeVisible(true), 100);
      } else {
        setDynamicReport(null);
        setNoResults(true);
        setActiveSection('score');
      }
    } catch (error) {
      console.error('Error fetching event data:', error);

      // Attempt cached JSON fallback
      const queryLower = eventQuery.toLowerCase().trim();
      const cachedKey = Object.keys(TOPIC_CACHE).find(
        (key) => queryLower.includes(key) || key.includes(queryLower)
      );
      const cachedData = cachedKey ? TOPIC_CACHE[cachedKey] : undefined;

      if (cachedData && cachedData.success && cachedData.total_matches > 0) {
        const data = cachedData;
        const beforePct = data.sentiment_before ?? { positive: 0, neutral: 0, negative: 0 };
        const afterPct = data.sentiment_after ?? { positive: 0, neutral: 0, negative: 0 };
        setDynamicReport({
          score: data.sentiment_score,
          scoreLabel: data.score_label,
          before: beforePct,
          after: afterPct,
          earlierEvidence: mapApiEvidence(data.earlier_evidence, beforePct),
          recentEvidence: mapApiEvidence(data.recent_evidence, afterPct),
          publicReactions: (data.public_reactions || []).map((reaction: {
            sentiment?: string;
            text?: string;
            source?: string;
            source_url?: string | null;
          }) => ({
            sentiment: (reaction.sentiment || 'neutral') as 'positive' | 'neutral' | 'negative',
            text: reaction.text || '',
            source: reaction.source || 'news',
            url: reaction.source_url || null,
          })),
          aiInsight:
            data.ai_insight?.text ||
            `Analysis of "${eventQuery}" shows ${data.sentiment_breakdown?.positive > 40 ? 'positive' : data.sentiment_breakdown?.negative > 40 ? 'negative' : 'mixed'} public sentiment across ${data.total_matches} mentions.`,
          expectedRecovery: data.ai_insight?.expected_recovery || 7,
          confidence: data.ai_insight?.confidence || 70,
          totalMatches: data.total_matches,
          emotions: data.emotions || [],
          dominantEmotion: data.dominant_emotion || 'neutral',
          sourceBreakdown: data.source_breakdown || { news: 0, youtube: 0 },
          keyTakeaways: data.ai_insight?.key_takeaways || [],
          recommendations: data.ai_insight?.recommendations || [],
          riskLevel: data.ai_insight?.risk_level || 'medium'
        });
        setNoResults(false);
        setActiveSection('score');
        setTimeout(() => setGaugeVisible(true), 100);
      } else {
        setDynamicReport(null);
        setNoResults(true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle manual event search query
  const handleSearch = () => {
    setActiveEventId(null);
    fetchEventData(searchQuery || undefined);
  };

  // Handle quick recent event click
  const handleQuickEvent = (event: (typeof RECENT_DELHI_EVENTS)[number]) => {
    setActiveEventId(event.id);
    setSearchQuery(event.label);
    fetchEventData(event.query);
  };

  const gaugeSegments = useMemo(() => {
    const gaugeCx = 200;
    const gaugeCy = 220;
    const outerRadius = 170;
    const innerRadius = 85;

    return SCORE_SEGMENTS.map((segment) => {
      const startAngle = scoreToGaugeAngle(segment.min);
      const endAngle = scoreToGaugeAngle(segment.max);
      const midAngle = (startAngle + endAngle) / 2;
      const labelPoint = polarPoint(gaugeCx, gaugeCy, outerRadius + 22, midAngle);

      return {
        ...segment,
        path: donutSegmentPath(gaugeCx, gaugeCy, outerRadius, innerRadius, startAngle, endAngle),
        labelPoint,
        midAngle,
      };
    });
  }, []);

  // Gauge animation
  useEffect(() => {
    if (!gaugeVisible || !dynamicReport) {
      return;
    }

    const targetScore = clamp(dynamicReport.score, SCORE_MIN, SCORE_MAX);
    const startAngle = -90;
    const endAngle = gaugeAngleFromScore(targetScore);
    const durationMs = 2300;
    let rafId = 0;
    let startTime: number | null = null;

    setDisplayScore(0);
    setNeedleAngle(startAngle);
    setActiveSegmentKey(null);

    const tick = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const progress = Math.min((timestamp - startTime) / durationMs, 1);
      const eased = easeOutBack(progress);
      const clampedEase = clamp(eased, 0, 1);

      setNeedleAngle(startAngle + (endAngle - startAngle) * eased);
      setDisplayScore(Math.round(targetScore * clampedEase));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      setNeedleAngle(endAngle);
      setDisplayScore(targetScore);
      setActiveSegmentKey(segmentForScore(targetScore));
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [dynamicReport?.score, gaugeVisible]);

  const trendSummary = useMemo(() => {
    if (!dynamicReport) {
      return { labelKey: 'Stable' as const, deltaText: '0', toneClass: 'border-slate-200 bg-slate-50 text-slate-700' };
    }
    const beforeNet = dynamicReport.before.positive - dynamicReport.before.negative;
    const afterNet = dynamicReport.after.positive - dynamicReport.after.negative;
    const delta = afterNet - beforeNet;

    if (delta > 4) {
      return {
        labelKey: 'Improving' as const,
        deltaText: `+${delta}`,
        toneClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      };
    }
    if (delta < -4) {
      return {
        labelKey: 'Declining' as const,
        deltaText: `${delta}`,
        toneClass: 'border-rose-200 bg-rose-50 text-rose-700',
      };
    }
    return {
      labelKey: 'Stable' as const,
      deltaText: `${delta > 0 ? '+' : ''}${delta}`,
      toneClass: 'border-slate-200 bg-slate-50 text-slate-700',
    };
  }, [dynamicReport]);

  const analysisSummary = useMemo(() => {
    if (!dynamicReport) return '';
    const eventQuery = searchQuery?.trim();
    const displayQuery = eventQuery || t('selected Delhi event');
    const toneWord =
      dynamicReport.after.positive > dynamicReport.after.negative + 6
        ? 'positive'
        : dynamicReport.after.negative > dynamicReport.after.positive + 6
          ? 'negative'
          : 'mixed';

    return `${t('Analysis of')} ${displayQuery} ${t('shows')} ${t(toneWord)} ${t('sentiment across')} ${dynamicReport.totalMatches} ${t('mentions in the last 30 days, with a')} ${t(trendSummary.labelKey)} ${t('recent trend.')}`;
  }, [dynamicReport, searchQuery, trendSummary.labelKey, t]);

  const renderSearchSection = () => (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-5xl py-8"
    >
      <div className="text-center">
      <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200/60 bg-indigo-50/60 px-3 py-1 text-xs font-semibold text-indigo-700">
        <Sparkles className="h-3.5 w-3.5" />
        {t('Event Intelligence Report')}
      </p>

      <h1 className="mt-4 text-[36px] font-bold leading-tight text-[var(--gov-navy)]">{t('Event-Based Sentiment Intelligence')}</h1>
      <p className="mx-auto mt-2 mb-6 max-w-4xl text-base text-[#6b7280]">
        {t('Track public sentiment for recent Delhi events. Search for any event or pick one from quick access to load 30-day news and social sentiment.')}
      </p>
      </div>

      {!!analysisSummary && (
        <div className="mb-4 flex items-center justify-center gap-2 text-sm">
          <span className="font-semibold text-indigo-700">{analysisSummary}</span>
          <button
            onClick={() => {
              setSearchQuery('');
              setActiveEventId(null);
              setEventQueryRequired(true);
              setNoResults(false);
              setDynamicReport(null);
              setGaugeVisible(false);
              setActiveSection('search');
            }}
            className="ml-2 text-xs text-rose-600 hover:underline"
          >
            {t('Clear')}
          </button>
        </div>
      )}

      <div className="mx-auto mb-3 w-full max-w-3xl">
        <p className="mb-2 text-center text-sm font-medium text-[var(--gov-navy)]">{t('Search Delhi event')}</p>
        <div className="rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200 transition-all duration-200 focus-within:ring-2 focus-within:ring-blue-400/60">
          <div className="flex items-center gap-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-200">
              <Search className="h-5 w-5" />
            </div>
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveEventId(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder={t('Type an event (for example Delhi Budget 2026, Jantar Mantar rally)...')}
              className="h-16 flex-1 rounded-xl border border-transparent bg-transparent px-4 text-base text-slate-800 placeholder-slate-400 outline-none"
            />
            <button
              onClick={handleSearch}
              className="inline-flex h-12 min-w-[110px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              {t('Search')}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-semibold text-[#334155]">{t('Recent Delhi events')}:</span>
        {RECENT_DELHI_EVENTS.map((event) => (
          <button
            key={event.id}
            onClick={() => handleQuickEvent(event)}
            className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] transition-all ${
              activeEventId === event.id
                ? 'bg-indigo-100 border border-indigo-300 text-indigo-700 font-medium'
                : 'ei-trending-chip text-[var(--gov-text)]'
            }`}
            title={`${t('Event date:')} ${event.eventDate}`}
          >
            {t(event.label)}
          </button>
        ))}
        {searchQuery && !activeEventId && (
          <span className="inline-flex items-center rounded-full bg-indigo-100 border border-indigo-300 px-3 py-1 text-[12px] text-indigo-700 font-medium">
            {searchQuery}
          </span>
        )}
      </div>
    </motion.section>
  );

  const renderLoading = () => (
    <div className="mt-6 grid gap-6 md:grid-cols-2">
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );

  const renderPrompt = () => (
    <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-8 text-center">
      <AlertCircle className="mx-auto h-12 w-12 text-indigo-500" />
      <h3 className="mt-4 text-lg font-semibold text-[var(--gov-navy)]">{t('Search an event to start analysis')}</h3>
      <p className="mt-2 text-sm text-[#475569]">
        {t('Event score and insights are shown after you enter a Delhi event query. You can type your own search or use one of the recent event chips above.')}
      </p>
    </div>
  );

  const renderNoData = () => (
    <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
      <AlertCircle className="mx-auto h-12 w-12 text-amber-500" />
      <h3 className="mt-4 text-lg font-semibold text-amber-800">{t('No Data Found')}</h3>
      <p className="mt-2 text-sm text-amber-700">
        {t('No news or social media content was found for this event query in the last 30 days. Try a different event phrase.')}
      </p>
    </div>
  );

  const renderScoreSection = () => {
    if (loading) return renderLoading();
    if (eventQueryRequired) return renderPrompt();
    if (noResults || !dynamicReport) return renderNoData();

    return (
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch lg:gap-4">
        <div className="lg:mt-8">
          <PeriodEvidencePanel title="Earlier" subtitle="" evidence={dynamicReport.earlierEvidence} />
        </div>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="ei-gauge-card flex flex-col justify-between rounded-2xl p-5 lg:-mt-4 lg:min-w-0"
          ref={gaugeCardRef}
        >
          <div>
            <h2 className="ei-section-title text-[32px] font-bold leading-tight text-[var(--gov-navy)]">
              {searchQuery?.trim() ? searchQuery.trim() : t('Selected Event')}
            </h2>
            <p className="mt-2 text-sm font-medium text-[var(--gov-text)]">{analysisSummary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-blue-200/70 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-blue-700">
                {t('Mentions:')} {dynamicReport.totalMatches}
              </span>
              <span className="rounded-full border border-indigo-200/70 bg-indigo-50/80 px-3 py-1 text-xs font-semibold text-indigo-700">
                {t('Confidence:')} {Math.round(dynamicReport.confidence)}%
              </span>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${trendSummary.toneClass}`}>
                {t('Earlier → Recent:')} {t(trendSummary.labelKey)} ({trendSummary.deltaText})
              </span>
            </div>
          </div>

          <div className="relative mt-4 h-[320px]">
            <svg className="h-full w-full" viewBox="0 0 400 300" aria-hidden="true">
              <defs>
                <filter id="ei-needleShadow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.35" />
                </filter>
                <filter id="ei-bandShadow" x="-5%" y="-5%" width="110%" height="110%">
                  <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.08" />
                </filter>
              </defs>

              {/* Colored wedge bands */}
              {gaugeSegments.map((segment) => (
                <g key={segment.key} className={`ei-segment ${activeSegmentKey === segment.key ? 'active' : ''}`}>
                  <path d={segment.path} fill={segment.color} stroke="white" strokeWidth="3" filter="url(#ei-bandShadow)" />
                </g>
              ))}

              {/* Zone labels — outside the arc */}
              {gaugeSegments.map((segment) => (
                <text
                  key={`label-${segment.key}`}
                  x={segment.labelPoint.x}
                  y={segment.labelPoint.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#334155"
                  fontSize="13"
                  fontWeight="800"
                  style={{ letterSpacing: '0.08em' }}
                >
                  {t(segment.label)}
                </text>
              ))}

              {/* Needle — points UP, rotated via SVG native rotate(angle, cx, cy) */}
              <polygon
                points="200,88 194,212 197,224 203,224 206,212"
                fill="#1e293b"
                filter="url(#ei-needleShadow)"
                transform={`rotate(${needleAngle}, 200, 220)`}
              />

              {/* Center cap */}
              <circle cx="200" cy="220" r="14" fill="#1e293b" />
              <circle cx="200" cy="220" r="8" fill="#334155" />
              <circle cx="200" cy="220" r="4" fill="#94a3b8" />

              {/* Scale: 0 and 900 */}
              <text x="22" y="240" textAnchor="end" fill="#64748b" fontSize="15" fontWeight="700">0</text>
              <text x="378" y="240" textAnchor="start" fill="#64748b" fontSize="15" fontWeight="700">900</text>
            </svg>
            <div className="absolute -bottom-3 left-1/2 w-full -translate-x-1/2 text-center">
              <p className="ei-score-number text-5xl font-extrabold leading-none text-[var(--gov-navy)]">{displayScore}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Out of 900')}</p>
              <p className="mt-2 text-base font-semibold text-[var(--gov-text)]">
                {activeSegmentKey ? t(dynamicReport.scoreLabel) : t('Analyzing live public sentiment...')}
              </p>
            </div>
          </div>
        </motion.section>

        <div className="lg:mt-8">
          <PeriodEvidencePanel title="Recent" subtitle="" evidence={dynamicReport.recentEvidence} />
        </div>
      </div>
    );
  };

  const renderReactionsSection = () => {
    if (loading) return renderLoading();
    if (eventQueryRequired) return renderPrompt();
    if (noResults || !dynamicReport) return renderNoData();

    return (
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.11 }}
        className="mt-6 p-1"
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[var(--gov-navy)]" />
          <h2 className="ei-section-title text-xl font-semibold text-[var(--gov-navy)]">{t('Public Reactions')}</h2>
        </div>
        <p className="mt-2 text-sm text-[var(--gov-muted)]">{t('Sample quotes from news and YouTube comments')}</p>

        <div className="no-scrollbar mt-4 h-[calc(100vh-20rem)] space-y-2.5 overflow-y-auto pr-1">
          {dynamicReport.publicReactions.length > 0 ? (
            dynamicReport.publicReactions.map((reaction, idx) => {
              const config = reaction.sentiment === 'positive'
                ? { bg: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', border: '#bbf7d0', icon: ThumbsUp, color: '#16a34a', labelKey: 'Positive' as const }
                : reaction.sentiment === 'negative'
                  ? { bg: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)', border: '#fecaca', icon: ThumbsDown, color: '#dc2626', labelKey: 'Negative' as const }
                  : { bg: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', border: '#e2e8f0', icon: Minus, color: '#64748b', labelKey: 'Neutral' as const };
              const Icon = config.icon;
              const source = (reaction.source || 'news').toLowerCase();
              const SourceIcon = source === 'instagram' ? Instagram : source === 'twitter' ? Twitter : source === 'youtube' ? Youtube : Newspaper;
              const sourceLabel =
                source === 'youtube'
                  ? t('YouTube')
                  : source === 'twitter'
                    ? t('Twitter')
                    : source === 'instagram'
                      ? t('Instagram')
                      : t('News');
              const isClickable = Boolean(reaction.url);
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.07 }}
                  className={`ei-reaction-chip rounded-xl border p-4 shadow-sm ${isClickable ? 'cursor-pointer' : 'cursor-default'}`}
                  style={{ background: config.bg, borderColor: config.border }}
                  onClick={() => {
                    if (reaction.url) window.open(reaction.url, '_blank', 'noopener,noreferrer');
                  }}
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold" style={{ color: config.color, borderColor: config.border, backgroundColor: 'rgba(255,255,255,0.75)' }}>
                      <Icon className="ei-reaction-icon h-3.5 w-3.5" />
                      {t(config.labelKey)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      <SourceIcon className={`h-3.5 w-3.5 ${source === 'youtube' ? 'text-red-600' : source === 'twitter' ? 'text-sky-500' : source === 'instagram' ? 'text-pink-600' : 'text-slate-500'}`} />
                      {sourceLabel}
                    </span>
                    {isClickable ? (
                      <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
                        {t('Open source')}
                      </span>
                    ) : null}
                  </div>
                  <p className="border-l-2 border-white/70 pl-3 text-[14px] leading-relaxed text-[var(--gov-text)]">&quot;{t(reaction.text)}&quot;</p>
                </motion.div>
              );
            })
          ) : (
            <p className="py-8 text-center text-sm text-[var(--gov-muted)]">{t('No public reactions available')}</p>
          )}
        </div>
      </motion.section>
    );
  };

  const renderInsightsSection = () => {
    if (loading) return renderLoading();
    if (eventQueryRequired) return renderPrompt();
    if (noResults || !dynamicReport) return renderNoData();

    return (
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.16 }}
        className="mt-6 w-full px-1"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-[var(--gov-navy)]" />
            <h2 className="text-2xl font-semibold text-[var(--gov-navy)]">{t('AI Insights')}</h2>
          </div>
          <span className="text-sm font-semibold text-[var(--gov-text)]">
            {t('Risk level:')}{' '}
            {t(
              dynamicReport.riskLevel === 'high'
                ? 'High'
                : dynamicReport.riskLevel === 'low'
                  ? 'Low'
                  : 'Medium',
            )}
          </span>
        </div>

        <div className="mt-5 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Executive Brief')}</p>
            <p className="mt-2 text-[15px] leading-8 text-[var(--gov-text)]">{t(dynamicReport.aiInsight)}</p>
            <p className="mt-3 text-[15px] leading-8 text-[var(--gov-text)]">{analysisSummary}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Trend Interpretation')}</p>
            <p className="mt-2 text-[15px] leading-8 text-[var(--gov-text)]">
              {t('Sentiment momentum is currently')}{' '}
              <span className="font-semibold text-[var(--gov-navy)]">{t(trendSummary.labelKey)}</span>
              {' '}
              {t('with a net shift of')}{' '}
              <span className="font-semibold text-[var(--gov-navy)]">{trendSummary.deltaText}</span>{' '}
              {t('points from earlier to recent reactions.')}{' '}
              {t('The dominant emotion remains')}{' '}
              <span className="font-semibold text-[var(--gov-navy)]">{t(dynamicReport.dominantEmotion)}</span>
              {'. '}
              {t('suggesting the conversation baseline is being driven by that emotional profile.')}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Evidence Snapshot')}</p>
            <div className="mt-2 grid grid-cols-1 gap-3 text-sm text-[var(--gov-text)] sm:grid-cols-2 lg:grid-cols-4">
              <div className="border-b border-slate-200 pb-2">
                <p className="text-[var(--gov-muted)]">{t('Mentions analyzed')}</p>
                <p className="text-lg font-semibold text-[var(--gov-navy)]">{dynamicReport.totalMatches}</p>
              </div>
              <div className="border-b border-slate-200 pb-2">
                <p className="text-[var(--gov-muted)]">{t('Confidence')}</p>
                <p className="text-lg font-semibold text-[var(--gov-navy)]">{Math.round(dynamicReport.confidence)}%</p>
              </div>
              <div className="border-b border-slate-200 pb-2">
                <p className="text-[var(--gov-muted)]">{t('Expected recovery')}</p>
                <p className="text-lg font-semibold text-[var(--gov-navy)]">+{dynamicReport.expectedRecovery}%</p>
              </div>
              <div className="border-b border-slate-200 pb-2">
                <p className="text-[var(--gov-muted)]">{t('Current sentiment score')}</p>
                <p className="text-lg font-semibold text-[var(--gov-navy)]">{Math.round(dynamicReport.score)}</p>
              </div>
            </div>
          </div>

          {dynamicReport.keyTakeaways && dynamicReport.keyTakeaways.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Key Takeaways')}</p>
              <ul className="mt-2 space-y-2">
                {dynamicReport.keyTakeaways.map((takeaway, idx) => (
                  <li key={idx} className="text-[15px] leading-7 text-[var(--gov-text)]">
                    <span className="mr-2 font-semibold text-[var(--gov-navy)]">{idx + 1}.</span>
                    {t(takeaway)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--gov-muted)]">{t('Action Plan')}</p>
            {dynamicReport.recommendations && dynamicReport.recommendations.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {dynamicReport.recommendations.map((recommendation, idx) => (
                  <li key={idx} className="text-[15px] leading-7 text-[var(--gov-text)]">
                    <span className="mr-2 font-semibold text-[var(--gov-navy)]">-</span>
                    {t(recommendation)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[15px] leading-7 text-[var(--gov-text)]">
                {t('No tactical recommendation generated for this event yet.')}
              </p>
            )}
          </div>
        </div>
      </motion.section>
    );
  };

  return (
    <div className="ei-page h-[calc(100vh-5rem)] overflow-hidden">
      <div className="flex h-full w-full overflow-hidden">
        <EventImpactSidebarNavigation
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          hasData={Boolean(dynamicReport) && !noResults}
        />

        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
            {activeSection === 'search' && renderSearchSection()}
            {activeSection === 'score' && renderScoreSection()}
            {activeSection === 'reactions' && renderReactionsSection()}
            {activeSection === 'insights' && renderInsightsSection()}
          </div>
        </main>
      </div>
    </div>
  );
};
