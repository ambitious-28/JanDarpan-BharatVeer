import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bus,
  Clock3,
  Construction,
  Droplets,
  MapPin,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import slide1 from '../../assets/hero-images/slide-1.jpeg';
import slide2 from '../../assets/hero-images/slide-2.jpeg';
import slide3 from '../../assets/hero-images/slide-3.jpeg';
import slide4 from '../../assets/hero-images/slide-4.jpeg';
import mapImage from '../../assets/map.png';
import ndtvImage from '../../assets/ndtv.jpeg';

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
  state: string;
  constituency: string;
  location: string;
  issueCategory: IssueCategory;
  description: string;
  severity: Severity;
  sentiment: Sentiment;
  submittedAt: string;
};

interface TopIssuesPanelProps {
  reports: CivicReport[];
  compact?: boolean;
  hideHeader?: boolean;
}

type IssueSignal = {
  category: IssueCategory;
  count: number;
  percentage: number;
  affectedAreas: number;
  severity: 'high' | 'medium' | 'low';
  trend: 'up' | 'down' | 'stable';
  trendValue: number;
  insight: string;
  negativeShare: number;
  highSeverityShare: number;
  recent48h: number;
  latestUpdateLabel: string;
  topConstituencies: string[];
  priorityScore: number;
};

type ConstituencyHotspot = {
  constituency: string;
  score: number;
  reports: number;
  recent24h: number;
  topIssue: IssueCategory;
  negativeShare: number;
};

const SEVERITY_WEIGHT: Record<Severity, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

const ISSUE_INTELLIGENCE: Partial<Record<IssueCategory, string>> = {
  'Road Infrastructure': 'Road safety and commute friction remain active grievance drivers in dense corridors.',
  'Public Transport': 'Route reliability and feeder timing are shaping commuter sentiment in key clusters.',
  'Water Supply': 'Intermittent supply windows are amplifying household and market-level dissatisfaction.',
  Electricity: 'Power interruptions are influencing cost-of-living narratives and local trust.',
  Healthcare: 'Queue delays and service access bottlenecks are increasing pressure on local representatives.',
  Education: 'Facility upkeep and classroom readiness remain recurring governance concerns.',
  'Women Safety': 'Low-light and patrol visibility gaps are producing high-salience safety narratives.',
  'Garbage Collection': 'Missed pickup cycles are reinforcing perceptions of uneven civic delivery.',
  Unemployment: 'Economic insecurity is escalating political sensitivity among younger voter cohorts.',
  Other: 'Cross-cutting concerns are surfacing and should be triaged for deeper root-cause mapping.',
};

const ACTION_QUEUE_BY_ISSUE: Partial<Record<IssueCategory, string>> = {
  'Road Infrastructure': 'Publish a micro-zone repair and completion tracker for high-volume corridors.',
  'Public Transport': 'Coordinate with depot operations to restore peak-hour headways on stressed routes.',
  'Water Supply': 'Release ward-level supply stabilization timelines and alternate tanker schedules.',
  Electricity: 'Share transformer load-balancing updates and outage restoration windows by cluster.',
  Healthcare: 'Deploy temporary queue management at overloaded centers and publish triage counters.',
  Education: 'Escalate urgent facility maintenance and communicate closure-impact alternatives.',
  'Women Safety': 'Prioritize night-light fixes, hotspot patrol visibility, and public safety checkpoints.',
  'Garbage Collection': 'Enforce secondary lane pickup compliance and publish missed-cycle closure reports.',
  Unemployment: 'Trigger local employment desk outreach with skill-link and placement updates.',
  Other: 'Run issue-specific diagnostics and classify ownership for rapid cross-department action.',
};

function formatHoursSince(timestampMs: number): string {
  if (!Number.isFinite(timestampMs)) {
    return 'updated recently';
  }

  const hours = Math.max(1, Math.round((Date.now() - timestampMs) / (1000 * 60 * 60)));
  return hours <= 1 ? 'updated 1h ago' : `updated ${hours}h ago`;
}

function getSeverityBucket(highSeverityShare: number, negativeShare: number): 'high' | 'medium' | 'low' {
  if (highSeverityShare >= 45 || negativeShare >= 70) {
    return 'high';
  }
  if (highSeverityShare >= 28 || negativeShare >= 55) {
    return 'medium';
  }
  return 'low';
}

function getTrendAndValue(recent48h: number, previous48h: number): { trend: 'up' | 'down' | 'stable'; trendValue: number } {
  const delta = recent48h - previous48h;

  if (delta === 0) {
    return { trend: 'stable', trendValue: 0 };
  }

  if (previous48h === 0) {
    return {
      trend: 'up',
      trendValue: Math.min(99, Math.max(8, recent48h * 14)),
    };
  }

  const percent = Math.min(99, Math.max(3, Math.abs(Math.round((delta / previous48h) * 100))));
  return {
    trend: delta > 0 ? 'up' : 'down',
    trendValue: percent,
  };
}

export const TopIssuesPanel = ({ reports, compact = false, hideHeader = false }: TopIssuesPanelProps) => {
  const { t } = useLanguage();
  const [isPaused, setIsPaused] = useState(false);

  const severityBucketLabel = (bucket: IssueSignal['severity']) =>
    bucket === 'high' ? t('High') : bucket === 'medium' ? t('Medium') : t('Low');

  const topIssues = useMemo((): IssueSignal[] => {
    const issueMap = new Map<
      IssueCategory,
      {
        count: number;
        areas: Set<string>;
        latestTimestamp: number;
        severities: { high: number; medium: number; low: number };
        sentiments: { positive: number; neutral: number; negative: number };
        recent48h: number;
        previous48h: number;
        constituencyCounts: Map<string, number>;
      }
    >();

    const now = Date.now();

    reports.forEach((report) => {
      const submittedAtMs = new Date(report.submittedAt).getTime();
      const ageHours = Number.isNaN(submittedAtMs)
        ? Number.POSITIVE_INFINITY
        : (now - submittedAtMs) / (1000 * 60 * 60);

      const current = issueMap.get(report.issueCategory) ?? {
        count: 0,
        areas: new Set<string>(),
        latestTimestamp: 0,
        severities: { high: 0, medium: 0, low: 0 },
        sentiments: { positive: 0, neutral: 0, negative: 0 },
        recent48h: 0,
        previous48h: 0,
        constituencyCounts: new Map<string, number>(),
      };

      current.count += 1;
      current.areas.add(report.constituency);
      current.latestTimestamp = Math.max(current.latestTimestamp, Number.isNaN(submittedAtMs) ? 0 : submittedAtMs);
      current.severities[report.severity.toLowerCase() as 'high' | 'medium' | 'low'] += 1;
      current.sentiments[report.sentiment.toLowerCase() as 'positive' | 'neutral' | 'negative'] += 1;
      current.constituencyCounts.set(report.constituency, (current.constituencyCounts.get(report.constituency) ?? 0) + 1);

      if (ageHours <= 48) {
        current.recent48h += 1;
      } else if (ageHours <= 96) {
        current.previous48h += 1;
      }

      issueMap.set(report.issueCategory, current);
    });

    const totalReports = Math.max(1, reports.length);

    return [...issueMap.entries()]
      .map(([category, data]) => {
        const percentage = Math.round((data.count / totalReports) * 100);
        const highSeverityShare = Math.round((data.severities.high / Math.max(1, data.count)) * 100);
        const negativeShare = Math.round((data.sentiments.negative / Math.max(1, data.count)) * 100);
        const { trend, trendValue } = getTrendAndValue(data.recent48h, data.previous48h);

        const topConstituencies = [...data.constituencyCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 2)
          .map(([name, count]) => `${name} (${count})`);

        const intelligenceLine = ISSUE_INTELLIGENCE[category] ?? 'Recurring issue trend detected from consolidated field signal.';
        const clusterLine =
          topConstituencies.length > 0
            ? `Priority clusters: ${topConstituencies.join(', ')}.`
            : 'Priority clusters are being mapped from incoming reports.';

        return {
          category,
          count: data.count,
          percentage,
          affectedAreas: data.areas.size,
          severity: getSeverityBucket(highSeverityShare, negativeShare),
          trend,
          trendValue,
          insight: `${intelligenceLine} ${clusterLine}`,
          negativeShare,
          highSeverityShare,
          recent48h: data.recent48h,
          latestUpdateLabel: formatHoursSince(data.latestTimestamp),
          topConstituencies,
          priorityScore:
            data.count * 2.4
            + highSeverityShare * 0.72
            + negativeShare * 0.44
            + Math.max(0, data.recent48h - data.previous48h) * 2.8,
        } satisfies IssueSignal;
      })
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [reports]);

  const hotspots = useMemo((): ConstituencyHotspot[] => {
    const constituencyMap = new Map<
      string,
      {
        reports: number;
        recent24h: number;
        weightedSeverity: number;
        negativeCount: number;
        issueCounts: Map<IssueCategory, number>;
      }
    >();

    const now = Date.now();

    reports.forEach((report) => {
      const submittedAtMs = new Date(report.submittedAt).getTime();
      const ageHours = Number.isNaN(submittedAtMs)
        ? Number.POSITIVE_INFINITY
        : (now - submittedAtMs) / (1000 * 60 * 60);

      const current = constituencyMap.get(report.constituency) ?? {
        reports: 0,
        recent24h: 0,
        weightedSeverity: 0,
        negativeCount: 0,
        issueCounts: new Map<IssueCategory, number>(),
      };

      current.reports += 1;
      current.weightedSeverity += SEVERITY_WEIGHT[report.severity];
      current.issueCounts.set(report.issueCategory, (current.issueCounts.get(report.issueCategory) ?? 0) + 1);

      if (report.sentiment === 'Negative') {
        current.negativeCount += 1;
      }

      if (ageHours <= 24) {
        current.recent24h += 1;
      }

      constituencyMap.set(report.constituency, current);
    });

    return [...constituencyMap.entries()]
      .map(([constituency, data]) => {
        const topIssue = [...data.issueCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Other';
        const negativeShare = Math.round((data.negativeCount / Math.max(1, data.reports)) * 100);

        return {
          constituency,
          reports: data.reports,
          recent24h: data.recent24h,
          topIssue,
          negativeShare,
          score: Math.round(
            data.reports * 2.2
            + data.weightedSeverity * 1.8
            + data.negativeCount * 1.9
            + data.recent24h * 3.6,
          ),
        } satisfies ConstituencyHotspot;
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [reports]);

  const actionQueue = useMemo(() => {
    return topIssues.slice(0, 3).map((issue, index) => {
      const deadline = index === 0 ? 'Next 6h' : index === 1 ? 'Today' : 'Next 24h';
      return {
        id: `${issue.category}-${index}`,
        title: `${issue.category} response cycle`,
        deadline,
        details: `${issue.recent48h} new reports in 48h | ${issue.negativeShare}% negative sentiment | ${issue.highSeverityShare}% high severity mix.`,
        recommendation:
          ACTION_QUEUE_BY_ISSUE[issue.category]
          ?? 'Activate joint field review and publish progress updates for affected neighborhoods.',
      };
    });
  }, [topIssues]);

  const getSeverityColor = (severity: 'high' | 'medium' | 'low') => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'medium':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'low':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    }
  };

  const getIssueTheme = (category: IssueCategory) => {
    switch (category) {
      case 'Water Supply':
        return {
          icon: <Droplets className="h-4 w-4" />,
          chip: 'bg-blue-100 text-blue-700 border-blue-200',
          glow: 'shadow-blue-100/60',
          bgImage: 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-blue-100/20',
        };
      case 'Electricity':
        return {
          icon: <Zap className="h-4 w-4" />,
          chip: 'bg-amber-100 text-amber-700 border-amber-200',
          glow: 'shadow-amber-100/60',
          bgImage: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-amber-100/20',
        };
      case 'Road Infrastructure':
        return {
          icon: <Construction className="h-4 w-4" />,
          chip: 'bg-orange-100 text-orange-700 border-orange-200',
          glow: 'shadow-orange-100/60',
          bgImage: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-orange-100/20',
        };
      case 'Public Transport':
        return {
          icon: <Bus className="h-4 w-4" />,
          chip: 'bg-indigo-100 text-indigo-700 border-indigo-200',
          glow: 'shadow-indigo-100/60',
          bgImage: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-indigo-100/20',
        };
      case 'Healthcare':
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          chip: 'bg-rose-100 text-rose-700 border-rose-200',
          glow: 'shadow-rose-100/60',
          bgImage: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-rose-100/20',
        };
      case 'Unemployment':
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          chip: 'bg-violet-100 text-violet-700 border-violet-200',
          glow: 'shadow-violet-100/60',
          bgImage: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-violet-100/20',
        };
      case 'Education':
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          chip: 'bg-emerald-100 text-emerald-700 border-emerald-200',
          glow: 'shadow-emerald-100/60',
          bgImage: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-emerald-100/20',
        };
      case 'Women Safety':
        return {
          icon: <ShieldAlert className="h-4 w-4" />,
          chip: 'bg-pink-100 text-pink-700 border-pink-200',
          glow: 'shadow-pink-100/60',
          bgImage: 'https://images.unsplash.com/photo-1573497019236-17f8177b81e8?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-pink-100/20',
        };
      case 'Garbage Collection':
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          chip: 'bg-slate-100 text-slate-700 border-slate-200',
          glow: 'shadow-slate-100/60',
          bgImage: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-slate-100/20',
        };
      default:
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          chip: 'bg-slate-100 text-slate-700 border-slate-200',
          glow: 'shadow-slate-100/60',
          bgImage: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=600&q=80',
          overlay: 'bg-gradient-to-br from-white/40 to-slate-100/20',
        };
    }
  };

  const loopedIssues = [...topIssues, ...topIssues];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="space-y-6 pb-4"
    >
      {!hideHeader && (
        <div>
          <h2 className="flex items-center gap-2 text-3xl font-bold text-[var(--gov-navy)]">
            <AlertTriangle className="h-8 w-8 text-[var(--gov-saffron)]" />
            {t('Most Reported Issues')}
          </h2>
          <p className="mt-2 text-[var(--gov-muted)]">
            {t('Field issue pressure ranked by volume, severity, and sentiment momentum.')}
          </p>
        </div>
      )}

      {topIssues.length > 0 && (
        <div
          className="relative overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-slate-50/90 to-white/80 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.06)]"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#f8fafc] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#f8fafc] to-transparent" />

          <div
            className="top-issues-scroll-track"
            style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
          >
            {loopedIssues.map((issue, index) => {
              const theme = getIssueTheme(issue.category);

              return (
                <motion.div
                  key={`${issue.category}-${index}`}
                  whileHover={{ y: -5, scale: 1.015 }}
                  transition={{ duration: 0.25 }}
                  className={`group relative w-[278px] overflow-hidden rounded-2xl border border-white/70 bg-white/75 p-4 shadow-xl ${theme.glow}`}
                  style={{ backdropFilter: 'blur(12px)' }}
                >
                  <div className="absolute inset-0 z-0">
                    <div
                      className="absolute inset-0 bg-cover bg-center opacity-[0.65] transition-all duration-300 group-hover:scale-105 group-hover:opacity-[0.75]"
                      style={{
                        backgroundImage: `url(${theme.bgImage})`,
                        filter: 'saturate(1.15)',
                      }}
                    />
                    <div className={`absolute inset-0 ${theme.overlay}`} />
                  </div>

                  <div className="relative z-10 flex h-full flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`inline-flex items-center justify-center rounded-full border p-1.5 ${theme.chip}`}>
                          {theme.icon}
                        </span>
                        <h3 className="truncate text-base font-semibold text-[var(--gov-navy)]">
                          {t(issue.category)}
                        </h3>
                      </div>
                      <span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {t(issue.latestUpdateLabel)}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--gov-muted)] line-clamp-2">
                      {t(issue.insight)}
                    </p>

                    <div className="rounded-xl border border-white/60 bg-white/60 p-2.5">
                      <div className="flex items-center justify-between text-sm font-semibold text-[var(--gov-navy)]">
                        <span>
                          {issue.count} {t('reports')}
                        </span>
                        <span>
                          {issue.affectedAreas} {t('constituencies')}
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs text-slate-600">
                        {t('Sentiment risk')} {issue.negativeShare}% | {t('High severity')} {issue.highSeverityShare}%
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${getSeverityColor(issue.severity)}`}>
                        {severityBucketLabel(issue.severity)} {t('urgency')}
                      </span>

                      <div className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {issue.trend === 'up' ? (
                          <>
                            <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
                            <span className="text-rose-600">+{issue.trendValue}%</span>
                          </>
                        ) : issue.trend === 'down' ? (
                          <>
                            <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-emerald-700">-{issue.trendValue}%</span>
                          </>
                        ) : (
                          <>
                            <Activity className="h-3.5 w-3.5 text-slate-500" />
                            <span>{t('Stable')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {topIssues.length > 0 && !compact && (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <section
            className="rounded-3xl border border-white/70 bg-white/75 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.06)]"
            style={{ backdropFilter: 'blur(12px)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[var(--gov-navy)]">{t('Public Sentiment Issue Matrix')}</h3>
                <p className="mt-1 text-sm text-[var(--gov-muted)]">
                  {t('Cross-view of report volume, severity concentration, and 48-hour sentiment momentum.')}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                <Clock3 className="h-3.5 w-3.5" />
                {t('Live synthesis')}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {topIssues.slice(0, 5).map((issue, index) => {
                const theme = getIssueTheme(issue.category);
                return (
                  <div
                    key={`matrix-${issue.category}`}
                    className="rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                          {index + 1}
                        </span>
                        <span className={`inline-flex items-center justify-center rounded-full border p-1 ${theme.chip}`}>
                          {theme.icon}
                        </span>
                        <span className="font-semibold text-[var(--gov-navy)]">{t(issue.category)}</span>
                      </div>

                      <div className="text-xs font-semibold text-slate-600">
                        {issue.count} {t('reports')} | {issue.percentage}% {t('share')}
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--gov-navy)] to-[var(--gov-saffron)]"
                        style={{ width: `${Math.max(10, issue.percentage)}%` }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span>
                        {t('Negative')} {issue.negativeShare}%
                      </span>
                      <span>
                        {t('High severity')} {issue.highSeverityShare}%
                      </span>
                      <span>
                        {issue.recent48h} {t('new in 48h')}
                      </span>
                      <span className="font-semibold">{t(issue.latestUpdateLabel)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid gap-4">
            <section
              className="rounded-3xl border border-white/70 bg-white/75 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.06)]"
              style={{ backdropFilter: 'blur(12px)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[var(--gov-navy)]">{t('Constituency Hotspots')}</h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
                  <MapPin className="h-3.5 w-3.5" />
                  {t('Priority watchlist')}
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {hotspots.map((hotspot, index) => (
                  <div
                    key={`hotspot-${hotspot.constituency}`}
                    className="rounded-xl border border-slate-200/75 bg-white/85 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                          {index + 1}
                        </span>
                        <p className="text-sm font-semibold text-[var(--gov-navy)]">{t(hotspot.constituency)}</p>
                      </div>
                      <span className="text-xs font-semibold text-slate-600">
                        {t('Score')} {hotspot.score}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {hotspot.reports} {t('reports')} | {hotspot.recent24h} {t('in 24h')} | {hotspot.negativeShare}%{' '}
                      {t('negative')} | {t('Top issue')}: {t(hotspot.topIssue)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section
              className="rounded-3xl border border-white/70 bg-gradient-to-br from-slate-900 to-[#102949] p-5 text-white shadow-[0_18px_44px_rgba(11,47,91,0.24)]"
            >
              <h3 className="text-lg font-bold">{t('Strategic Action Queue')}</h3>
              <p className="mt-1 text-sm text-blue-100">
                {t('Priority response sequence derived from current issue pressure and sentiment mix.')}
              </p>

              <div className="mt-4 space-y-2.5">
                {actionQueue.map((action, index) => (
                  <div
                    key={action.id}
                    className="rounded-xl border border-white/20 bg-white/10 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">
                        {index + 1}. {t(action.title)}
                      </p>
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-blue-100">
                        {t(action.deadline)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-blue-100">{t(action.details)}</p>
                    <p className="mt-1 text-xs text-blue-50">{t(action.recommendation)}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </motion.div>
  );
};
