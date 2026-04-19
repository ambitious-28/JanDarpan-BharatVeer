import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, TrendingUp, TrendingDown, Droplet, Lightbulb, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { FIELD_FEEDBACK_MAP_SIGNALS, type FieldFeedbackRiskBand } from '../../data/fieldFeedbackMapSignals';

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

interface LeaderboardItem {
  rank: number;
  name: string;
  reports: number;
  topIssue: IssueCategory;
  trend: 'up' | 'down' | 'stable';
  trendValue: number;
  insight: string;
  pressureScore: number;
  mapComplaints: number;
  negativeSentiment: number;
  localReports: number;
}

interface LeaderboardPanelProps {
  reports: CivicReport[];
}

const getIssueColor = (issue: IssueCategory): { bg: string; text: string; border: string } => {
  const colors: Record<IssueCategory, { bg: string; text: string; border: string }> = {
    'Water Supply': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    'Electricity': { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    'Road Infrastructure': { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
    'Public Transport': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    'Healthcare': { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    'Education': { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    'Women Safety': { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
    'Garbage Collection': { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
    'Unemployment': { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
    'Other': { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
  };
  return colors[issue] || colors['Other'];
};

const getIssueIcon = (issue: IssueCategory) => {
  const iconMap: Record<IssueCategory, React.ReactNode> = {
    'Water Supply': <Droplet className="w-4 h-4" />,
    'Electricity': <Lightbulb className="w-4 h-4" />,
    'Road Infrastructure': <AlertCircle className="w-4 h-4" />,
    'Public Transport': <AlertCircle className="w-4 h-4" />,
    'Healthcare': <AlertCircle className="w-4 h-4" />,
    'Education': <AlertCircle className="w-4 h-4" />,
    'Women Safety': <AlertCircle className="w-4 h-4" />,
    'Garbage Collection': <AlertCircle className="w-4 h-4" />,
    'Unemployment': <AlertCircle className="w-4 h-4" />,
    'Other': <AlertCircle className="w-4 h-4" />,
  };
  return iconMap[issue] || iconMap['Other'];
};

const getMedalEmoji = (rank: number) => {
  switch (rank) {
    case 1:
      return '\u{1F947}';
    case 2:
      return '\u{1F948}';
    case 3:
      return '\u{1F949}';
    default:
      return '';
  }
};

function normalizeIssue(issue: string): IssueCategory {
  const normalized = issue.trim().toLowerCase();
  if (normalized === 'water supply') return 'Water Supply';
  if (normalized === 'electricity') return 'Electricity';
  if (normalized === 'unemployment') return 'Unemployment';
  if (normalized === 'road infrastructure' || normalized === 'parking') return 'Road Infrastructure';
  if (normalized === 'public transport' || normalized === 'transport') return 'Public Transport';
  if (normalized === 'healthcare') return 'Healthcare';
  if (normalized === 'education') return 'Education';
  if (normalized === 'women safety') return 'Women Safety';
  if (normalized === 'garbage collection') return 'Garbage Collection';
  return 'Other';
}

function addIssueScore(issueScores: Map<IssueCategory, number>, issue: IssueCategory, value: number) {
  issueScores.set(issue, (issueScores.get(issue) ?? 0) + value);
}

function pickTopIssue(issueScores: Map<IssueCategory, number>): IssueCategory {
  if (!issueScores.size) {
    return 'Other';
  }
  return [...issueScores.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

function riskWeight(risk: FieldFeedbackRiskBand): number {
  if (risk === 'High') {
    return 3;
  }
  if (risk === 'Medium') {
    return 2;
  }
  return 1;
}

function composeInsight(
  constituency: string,
  fallbackInsight: string | undefined,
  topIssue: IssueCategory,
  momentum: number,
): string {
  const momentumNote =
    momentum >= 2
      ? 'Fresh complaints accelerated in the last 24 hours.'
      : momentum <= -2
        ? 'New complaint inflow cooled over the last 24 hours.'
        : 'Complaint inflow remains steady this cycle.';

  if (fallbackInsight) {
    return `${fallbackInsight} ${momentumNote}`;
  }

  return `${constituency}: ${topIssue} remains the dominant complaint theme. ${momentumNote}`;
}

export const LeaderboardPanel = ({ reports }: LeaderboardPanelProps) => {
  const { t } = useLanguage();
  const [activeRow, setActiveRow] = useState<number | null>(null);

  const getTrendNode = (item: LeaderboardItem) => {
    if (item.trend === 'up') {
      return (
        <div className="flex items-center gap-1 text-red-500 font-semibold">
          <TrendingUp className="w-4 h-4" />
          <span>+{item.trendValue}%</span>
        </div>
      );
    }

    if (item.trend === 'down') {
      return (
        <div className="flex items-center gap-1 text-green-500 font-semibold">
          <TrendingDown className="w-4 h-4" />
          <span>-{item.trendValue}%</span>
        </div>
      );
    }

    return <span className="font-semibold text-blue-500">{t('Stable')}</span>;
  };

  const leaderboard = useMemo(() => {
    const constituencyNames = [...new Set([...Object.keys(FIELD_FEEDBACK_MAP_SIGNALS), ...reports.map((r) => r.constituency)])];
    const now = Date.now();

    const items = constituencyNames.map((name) => {
      const localReports = reports.filter((r) => r.constituency === name);
      const signal = FIELD_FEEDBACK_MAP_SIGNALS[name];

      const issueScores = new Map<IssueCategory, number>();
      let highSeverityCount = 0;
      let mediumSeverityCount = 0;
      let negativeLocal = 0;
      let recent24h = 0;
      let previous24to72h = 0;

      for (const report of localReports) {
        const issueWeight = report.severity === 'High' ? 3.2 : report.severity === 'Medium' ? 2.2 : 1.3;
        addIssueScore(issueScores, report.issueCategory, issueWeight);

        if (report.severity === 'High') {
          highSeverityCount += 1;
        } else if (report.severity === 'Medium') {
          mediumSeverityCount += 1;
        }

        if (report.sentiment === 'Negative') {
          negativeLocal += 1;
        }

        const submittedAt = new Date(report.submittedAt).getTime();
        if (!Number.isNaN(submittedAt)) {
          const ageHours = (now - submittedAt) / (1000 * 60 * 60);
          if (ageHours <= 24) {
            recent24h += 1;
          } else if (ageHours <= 72) {
            previous24to72h += 1;
          }
        }
      }

      if (signal) {
        signal.topIssues.forEach((issue, idx) => {
          addIssueScore(issueScores, normalizeIssue(issue), (3 - idx) * 1.5);
        });
      }

      const mapComplaints = signal?.mapComplaints ?? Math.max(160, localReports.length * 28);
      const negativeSentiment = signal?.negativeSentiment
        ?? (localReports.length > 0 ? Math.round((negativeLocal / localReports.length) * 100) : 32);
      const risk = signal?.risk ?? (negativeSentiment >= 45 ? 'High' : negativeSentiment >= 34 ? 'Medium' : 'Low');
      const mapTrendDelta = signal?.trendDelta ?? 0;
      const momentum = recent24h - previous24to72h;
      const trendSignal = mapTrendDelta * 0.65 + momentum * 2.1;

      let trend: LeaderboardItem['trend'] = 'stable';
      if (trendSignal >= 4) {
        trend = 'up';
      } else if (trendSignal <= -3) {
        trend = 'down';
      }

      const trendValue = Math.max(1, Math.round(Math.abs(trendSignal)));
      const topIssue = pickTopIssue(issueScores);

      const severityLoad = highSeverityCount * 2.4 + mediumSeverityCount * 1.2;
      const reportsScore = Math.round(mapComplaints * 0.72 + localReports.length * 14 + severityLoad * 4.2);
      const pressureScore = Math.round(
        mapComplaints * 0.08
        + negativeSentiment * 0.92
        + severityLoad * 4
        + negativeLocal * 1.6
        + riskWeight(risk) * 8
        + Math.max(-6, Math.min(12, trendSignal)),
      );

      return {
        rank: 0,
        name,
        reports: reportsScore,
        topIssue,
        trend,
        trendValue,
        insight: composeInsight(name, signal?.summaryInsight, topIssue, momentum),
        pressureScore,
        mapComplaints,
        negativeSentiment,
        localReports: localReports.length,
      } as LeaderboardItem;
    });

    return items
      .sort((a, b) => {
        if (b.pressureScore !== a.pressureScore) {
          return b.pressureScore - a.pressureScore;
        }
        if (b.mapComplaints !== a.mapComplaints) {
          return b.mapComplaints - a.mapComplaints;
        }
        return b.reports - a.reports;
      })
      .map((item, index) => ({ ...item, rank: index + 1 }));
  }, [reports]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="h-full w-full px-4 py-6 sm:px-6 lg:px-8"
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
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div>
          <h2 className="flex items-center gap-2 text-3xl font-bold text-gray-900">
            <Award className="h-8 w-8 text-amber-500" />
            {t('Leaderboard')}
          </h2>
          <p className="mt-2 text-gray-600">
            {t('Constituencies ranked by reported issues and trending concerns')}
          </p>
        </div>

        {leaderboard.length > 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 items-end">
              {leaderboard.length > 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="flex flex-col items-center md:order-1 order-2"
                >
                  <PodiumCard item={leaderboard[1]} style={{ scale: 0.95, opacity: 0.9 }} compact getTrendNode={getTrendNode} />
                </motion.div>
              )}

              <motion.div
                initial={{ opacity: 0, y: -40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0 }}
                className="flex flex-col items-center md:order-2 order-1"
              >
                <PodiumCard item={leaderboard[0]} isFeatured={true} style={{ scale: 1.03 }} getTrendNode={getTrendNode} />
              </motion.div>

              {leaderboard.length > 2 && (
                <motion.div
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="flex flex-col items-center md:order-3 order-3"
                >
                  <PodiumCard item={leaderboard[2]} style={{ scale: 0.95, opacity: 0.9 }} compact getTrendNode={getTrendNode} />
                </motion.div>
              )}
            </div>
          </div>
        )}

        {leaderboard.length > 3 && (
          <div className="space-y-3">
            <h3 className="text-xl font-bold text-gray-900">{t('Remaining Rankings')}</h3>
            <div className="overflow-x-auto">
              <div className="min-w-[980px]">
                <div
                  className="grid gap-3 px-3 text-xs uppercase tracking-wide text-gray-500 font-semibold"
                  style={{ gridTemplateColumns: '80px 1fr 120px 160px 100px 2fr' }}
                >
                  <div>{t('Rank')}</div>
                  <div>{t('Constituency')}</div>
                  <div>{t('Reports')}</div>
                  <div>{t('Top issue')}</div>
                  <div>{t('Trend')}</div>
                  <div>{t('Insight')}</div>
                </div>
                <div className="space-y-3 mt-2">
                  {leaderboard.slice(3).map((item, index) => (
                    <LeaderboardRow
                      key={item.name}
                      item={item}
                      delay={0.2 + index * 0.05}
                      isActive={activeRow === item.rank}
                      onClick={() => setActiveRow(item.rank)}
                      getTrendNode={getTrendNode}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </motion.div>
  );
};

interface PodiumCardProps {
  item: LeaderboardItem;
  isFeatured?: boolean;
  style?: React.CSSProperties;
  compact?: boolean;
  getTrendNode: (item: LeaderboardItem) => React.ReactNode;
}

const PodiumCard = ({ item, isFeatured = false, style, compact = false, getTrendNode }: PodiumCardProps) => {
  const { t } = useLanguage();
  const issueColor = getIssueColor(item.topIssue);

  return (
    <motion.div
      whileHover={{ translateY: -8 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="w-full"
      style={style}
    >
      <div className={`relative rounded-2xl border backdrop-blur-xl overflow-hidden transition-all w-full ${
        compact ? 'max-w-[270px]' : 'max-w-[300px]'
      } ${
        isFeatured
          ? 'border-amber-300/50 bg-gradient-to-br from-white/20 to-white/10 shadow-2xl'
          : 'border-white/30 bg-white/10 shadow-lg'
      }`}>
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-400/10 via-orange-400/10 to-red-400/10 pointer-events-none" />

        <div
          className="relative flex flex-col gap-1.5"
          style={{
            paddingTop: 16,
            paddingBottom: 16,
            paddingLeft: 18,
            paddingRight: 18,
            minHeight: compact ? 170 : 180,
          }}
        >
          <div className="flex justify-center">
            <div className={`text-3xl transition-transform ${isFeatured ? 'scale-110' : 'scale-100'}`}>
              {getMedalEmoji(item.rank)}
            </div>
          </div>

          <div className="text-center">
            <p className={`font-bold tracking-wider ${isFeatured ? 'text-sm text-amber-600' : 'text-xs text-gray-600'}`}>
              {t('RANK')} #{item.rank}
            </p>
          </div>

          <h3 className="text-lg font-semibold text-center text-gray-900 leading-tight">
            {t(item.name)}
          </h3>

          <div className="text-center">
            <p className="font-bold text-[28px] leading-none text-gray-900">
              {item.reports}
            </p>
            <p className="text-xs text-gray-600">
              {t('Reports')}
            </p>
          </div>

          <div className={`${issueColor.bg} ${issueColor.border} border rounded-lg px-2.5 py-1.5`}>
            <div className="flex items-center gap-2 justify-center">
              <span className={issueColor.text}>{getIssueIcon(item.topIssue)}</span>
              <p className={`${issueColor.text} font-semibold text-xs text-center`}>
                {t(item.topIssue)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center">{getTrendNode(item)}</div>

          <p className="text-[11px] text-gray-700 text-center italic border-t border-white/20 pt-2 mt-1 line-clamp-1">
            &ldquo;{t(item.insight)}&rdquo;
          </p>
        </div>
      </div>
    </motion.div>
  );
};

interface LeaderboardRowProps {
  item: LeaderboardItem;
  delay: number;
  isActive: boolean;
  onClick: () => void;
  getTrendNode: (item: LeaderboardItem) => React.ReactNode;
}

const LeaderboardRow = ({ item, delay, isActive, onClick, getTrendNode }: LeaderboardRowProps) => {
  const { t } = useLanguage();
  const issueColor = getIssueColor(item.topIssue);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={`group rounded-xl p-3 px-4 transition-all cursor-pointer ${
        isActive
          ? 'border border-blue-400/50 bg-white/85 shadow-[0_0_0_2px_rgba(59,130,246,0.2)]'
          : 'border border-transparent bg-white/60 hover:bg-white/85 hover:shadow-[0_8px_20px_rgba(0,0,0,0.05)]'
      }`}
      style={{ backdropFilter: 'blur(10px)' }}
    >
      <div
        className="grid gap-3 items-center"
        style={{ gridTemplateColumns: '80px 1fr 120px 160px 100px 2fr' }}
      >
        <div className="w-14 h-12 rounded-lg bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
          <span className="font-bold text-white text-lg">#{item.rank}</span>
        </div>

        <div className="min-w-0">
          <p className="font-bold text-gray-900 text-xl leading-tight">{t(item.name)}</p>
        </div>

        <div className="text-gray-900 font-semibold">
          {item.reports} {t('Reports')}
        </div>

        <div className={`${issueColor.bg} ${issueColor.border} border rounded-full px-3 py-2 flex items-center gap-2 w-fit`}>
          <span className={issueColor.text}>{getIssueIcon(item.topIssue)}</span>
          <p className={`${issueColor.text} font-semibold text-sm`}>{t(item.topIssue)}</p>
        </div>

        <div>{getTrendNode(item)}</div>

        <div className="min-w-0">
          <p className="text-sm text-gray-600 truncate italic">&ldquo;{t(item.insight)}&rdquo;</p>
        </div>
      </div>
    </motion.div>
  );
};
