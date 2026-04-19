import { useEffect, useState } from 'react';
import { motion, useMotionValue, useTransform, animate, useMotionValueEvent } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, ThumbsUp, Meh, ThumbsDown } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface CurrentSentimentCardProps {
  currentScore: number;
  historical: Array<{
    date: string;
    sentiment_score: number;
    positive: number;
    neutral: number;
    negative: number;
    total_mentions: number;
  }>;
}

export const CurrentSentimentCard = ({ currentScore, historical }: CurrentSentimentCardProps) => {
  const { t, currentLanguage } = useLanguage();
  const latestData = historical[historical.length - 1];
  const previousData = historical.length > 1 ? historical[historical.length - 2] : null;

  const scoreChange = previousData ? currentScore - previousData.sentiment_score : 0;
  const changePercent = previousData && previousData.sentiment_score > 0
    ? ((scoreChange / previousData.sentiment_score) * 100).toFixed(1)
    : '0.0';

  const getSentimentCategory = (score: number) => {
    if (score >= 700) return { label: 'Very Positive', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' };
    if (score >= 550) return { label: 'Positive', color: 'text-green-600', bg: 'bg-green-50 border-green-200' };
    if (score >= 450) return { label: 'Neutral', color: 'text-slate-600', bg: 'bg-slate-50 border-slate-200' };
    if (score >= 350) return { label: 'Negative', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' };
    return { label: 'Critical', color: 'text-red-600', bg: 'bg-red-50 border-red-200' };
  };

  const category = getSentimentCategory(currentScore);

  const latestDateLabel =
    latestData?.date && !Number.isNaN(Date.parse(latestData.date))
      ? new Date(latestData.date).toLocaleDateString(currentLanguage, { month: 'short', day: 'numeric', year: 'numeric' })
      : latestData?.date
        ? latestData.date
        : t('today');

  // Animated gauge — track needle angle in React state so we can use SVG native rotate
  const animatedScore = useMotionValue(0);
  const displayScore = useTransform(animatedScore, (v) => Math.round(v));
  const [needleAngle, setNeedleAngle] = useState(-90); // degrees for SVG rotate(angle, cx, cy)

  useMotionValueEvent(animatedScore, 'change', (s) => {
    // Needle polygon points UP. SVG rotate is clockwise.
    // Score 0 → -90° (points left), 450 → 0° (points up), 900 → +90° (points right)
    setNeedleAngle(-90 + (s / 900) * 180);
  });

  useEffect(() => {
    const controls = animate(animatedScore, currentScore, {
      duration: 1.6,
      ease: [0.25, 0.1, 0.25, 1],
    });
    return controls.stop;
  }, [currentScore, animatedScore]);

  const getScoreColor = (score: number) => {
    if (score >= 700) return '#059669';
    if (score >= 550) return '#16a34a';
    if (score >= 450) return '#f59e0b';
    if (score >= 350) return '#ea580c';
    return '#dc2626';
  };

  const scoreColor = getScoreColor(currentScore);

  // Gauge geometry — center at (150, 140), needle rotates around this point
  const cx = 150;
  const cy = 140;
  const outerR = 115;
  const innerR = 55;
  const needleLen = outerR - 12; // needle tip stops just inside the band

  // Wedge-shaped arc segment (filled band between innerR and outerR)
  const describeWedge = (startPct: number, endPct: number) => {
    const startAngle = Math.PI + (startPct / 100) * Math.PI;
    const endAngle = Math.PI + (endPct / 100) * Math.PI;
    const x1o = cx + outerR * Math.cos(startAngle);
    const y1o = cy + outerR * Math.sin(startAngle);
    const x2o = cx + outerR * Math.cos(endAngle);
    const y2o = cy + outerR * Math.sin(endAngle);
    const x1i = cx + innerR * Math.cos(endAngle);
    const y1i = cy + innerR * Math.sin(endAngle);
    const x2i = cx + innerR * Math.cos(startAngle);
    const y2i = cy + innerR * Math.sin(startAngle);
    const large = endPct - startPct > 50 ? 1 : 0;
    return `M ${x1o} ${y1o} A ${outerR} ${outerR} 0 ${large} 1 ${x2o} ${y2o} L ${x1i} ${y1i} A ${innerR} ${innerR} 0 ${large} 0 ${x2i} ${y2i} Z`;
  };

  // 3 zones: Negative (red) | Neutral (amber/yellow) | Positive (green)
  const zones = [
    { start: 0, end: 33.33, color: '#dc2626', label: 'NEGATIVE' },
    { start: 33.33, end: 66.66, color: '#f59e0b', label: 'NEUTRAL' },
    { start: 66.66, end: 100, color: '#16a34a', label: 'POSITIVE' },
  ];

  // Label positions — placed outside the arc at midpoint of each zone
  const getLabelPos = (pct: number) => {
    const angle = Math.PI + (pct / 100) * Math.PI;
    const labelR = outerR + 22;
    return { x: cx + labelR * Math.cos(angle), y: cy + labelR * Math.sin(angle), angle };
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
      <h3 className="text-lg font-semibold text-slate-800">{t('Current Sentiment Analysis')}</h3>
      <p className="text-xs text-slate-500 mt-1">
        {t('Based on')} {latestData?.total_mentions || 0} {t('mentions from')} {latestDateLabel}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Gauge */}
        <div className="flex flex-col items-center">
          <div className="relative" style={{ width: 300, height: 190 }}>
            <svg width="300" height="190" viewBox="0 0 300 190" className="overflow-visible">
              <defs>
                <filter id="needleShadow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.35" />
                </filter>
                <filter id="bandShadow" x="-5%" y="-5%" width="110%" height="110%">
                  <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.08" />
                </filter>
              </defs>

              {/* Colored wedge bands */}
              {zones.map((zone, i) => (
                <path
                  key={i}
                  d={describeWedge(zone.start, zone.end)}
                  fill={zone.color}
                  stroke="white"
                  strokeWidth="2.5"
                  filter="url(#bandShadow)"
                />
              ))}

              {/* Zone labels — horizontal text outside the arc */}
              {zones.map((zone) => {
                const midPct = (zone.start + zone.end) / 2;
                const pos = getLabelPos(midPct);
                return (
                  <text
                    key={zone.label}
                    x={pos.x}
                    y={pos.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-slate-700 font-extrabold"
                    style={{ fontSize: '11px', letterSpacing: '0.08em' }}
                  >
                    {t(zone.label)}
                  </text>
                );
              })}

              {/* Animated needle — uses SVG native rotate(angle, cx, cy) which
                   guarantees correct pivot. Needle polygon points straight UP. */}
              <polygon
                points={`${cx},${cy - needleLen} ${cx - 6},${cy - 8} ${cx - 2},${cy + 4} ${cx + 2},${cy + 4} ${cx + 6},${cy - 8}`}
                fill="#1e293b"
                filter="url(#needleShadow)"
                transform={`rotate(${needleAngle}, ${cx}, ${cy})`}
              />
              {/* Center cap */}
              <circle cx={cx} cy={cy} r="12" fill="#1e293b" />
              <circle cx={cx} cy={cy} r="7" fill="#334155" />
              <circle cx={cx} cy={cy} r="3.5" fill="#94a3b8" />

              {/* Scale numbers: 0 and 900 */}
              <text x={cx - outerR - 4} y={cy + 20} textAnchor="end" className="fill-slate-500" style={{ fontSize: '14px', fontWeight: 700 }}>0</text>
              <text x={cx + outerR + 4} y={cy + 20} textAnchor="start" className="fill-slate-500" style={{ fontSize: '14px', fontWeight: 700 }}>900</text>
            </svg>
          </div>

          {/* Score + Badge */}
          <div className="mt-1 flex flex-col items-center gap-2">
            <motion.div
              className="text-4xl font-extrabold tabular-nums tracking-tight"
              style={{ color: scoreColor }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.8 }}
            >
              <motion.span>{displayScore}</motion.span>
            </motion.div>
            <motion.span
              className={`inline-flex items-center rounded-lg border px-3 py-1 text-xs font-semibold ${category.bg} ${category.color}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 1.0 }}
            >
              {t(category.label)}
            </motion.span>
          </div>

          {/* Change indicator */}
          {previousData && (
            <motion.div
              className={`mt-3 flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${
                scoreChange > 0
                  ? 'bg-emerald-50 text-emerald-600'
                  : scoreChange < 0
                  ? 'bg-red-50 text-red-600'
                  : 'bg-slate-50 text-slate-500'
              }`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
            >
              {scoreChange > 0 ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : scoreChange < 0 ? (
                <TrendingDown className="h-3.5 w-3.5" />
              ) : (
                <Minus className="h-3.5 w-3.5" />
              )}
              <span>
                {scoreChange > 0 ? '+' : ''}{scoreChange} ({scoreChange >= 0 ? '+' : ''}{changePercent}%) {t('from yesterday')}
              </span>
            </motion.div>
          )}
        </div>

        {/* Emotion Breakdown */}
        <div className="lg:col-span-2">
          <h4 className="text-sm font-semibold text-slate-700 mb-4">{t('Emotion Breakdown')}</h4>

          <div className="space-y-4">
            {/* Positive */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100">
                <ThumbsUp className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-slate-700">{t('Positive')}</span>
                  <span className="text-sm font-bold text-emerald-600">{latestData?.positive || 0}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${latestData?.positive || 0}%` }}
                    transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* Neutral */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 border border-slate-100">
                <Meh className="h-5 w-5 text-slate-500" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-slate-700">{t('Neutral')}</span>
                  <span className="text-sm font-bold text-slate-600">{latestData?.neutral || 0}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${latestData?.neutral || 0}%` }}
                    transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1], delay: 0.1 }}
                    className="h-full rounded-full bg-gradient-to-r from-slate-300 to-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* Negative */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 border border-red-100">
                <ThumbsDown className="h-5 w-5 text-red-500" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-slate-700">{t('Negative')}</span>
                  <span className="text-sm font-bold text-red-600">{latestData?.negative || 0}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${latestData?.negative || 0}%` }}
                    transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1], delay: 0.2 }}
                    className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-center">
              <div className="text-lg font-bold text-slate-800">{latestData?.total_mentions || 0}</div>
              <div className="text-[11px] text-slate-500">{t('Total Mentions')}</div>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/80 p-3 text-center">
              <div className="text-lg font-bold text-emerald-600">
                {latestData ? Math.round((latestData.positive / 100) * latestData.total_mentions) : 0}
              </div>
              <div className="text-[11px] text-slate-500">{t('Positive')}</div>
            </div>
            <div className="rounded-xl border border-red-100 bg-red-50/80 p-3 text-center">
              <div className="text-lg font-bold text-red-600">
                {latestData ? Math.round((latestData.negative / 100) * latestData.total_mentions) : 0}
              </div>
              <div className="text-[11px] text-slate-500">{t('Negative')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CurrentSentimentCard;
