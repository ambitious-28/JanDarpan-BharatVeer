import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, BrainCircuit, Flame, Lightbulb, Loader2, MapPin, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import CACHED_AI_INSIGHTS from '@/data/cache/ai-insights.json';

interface Insight {
  title: string;
  severity: 'positive' | 'neutral' | 'negative';
  trendLabel: string;
  trendDelta: string;
  confidence: number;
  summary: string;
  keyIssue: string;
  regions: string[];
  recommendation: string;
  sparkline: number[];
}

const FALLBACK_INSIGHTS: Insight[] = [
  {
    title: 'Water crisis deepens in North East Delhi',
    severity: 'negative',
    trendLabel: 'Critical Alert',
    trendDelta: '+22%',
    confidence: 87,
    summary: 'Negative sentiment surged 22% in Mustafabad and Karawal Nagar over the past week as residents report 4-6 hour daily water cuts. MLA Kapil Mishra faces mounting pressure on social media.',
    keyIssue: 'Water Supply',
    regions: ['North East Delhi', 'Shahdara'],
    recommendation: 'Deploy emergency tanker services and announce timeline for Yamuna water treatment plant upgrades.',
    sparkline: [80, 76, 72, 65, 60, 55, 50],
  },
  {
    title: 'Transport sentiment shifting in South West Delhi',
    severity: 'neutral',
    trendLabel: 'Trend Shift',
    trendDelta: 'Shifting',
    confidence: 79,
    summary: 'Dwarka and Najafgarh constituencies show mixed reactions to the Phase IV metro expansion delays. Commuters welcome new bus routes but demand faster metro completion.',
    keyIssue: 'Metro & Transport',
    regions: ['South West Delhi'],
    recommendation: 'Highlight interim bus route improvements while providing clear metro completion milestones.',
    sparkline: [42, 45, 48, 51, 49, 53, 56],
  },
  {
    title: 'Healthcare outreach gains traction in Central Delhi',
    severity: 'positive',
    trendLabel: 'Recovery',
    trendDelta: '+15%',
    confidence: 91,
    summary: 'Mohalla Clinic expansion in Chandni Chowk and Karol Bagh has driven a 15% increase in positive sentiment. Free health camps by AAP MLAs received strong social media endorsement.',
    keyIssue: 'Healthcare',
    regions: ['Central Delhi'],
    recommendation: 'Sustain momentum with weekly health camp updates and patient success stories on social media.',
    sparkline: [38, 42, 48, 53, 58, 63, 68],
  },
];

const severityConfig = {
  negative: {
    bg: 'bg-gradient-to-br from-red-600 to-rose-700',
    accentBg: 'bg-red-500/20',
    deltaBg: 'bg-white/20 text-white',
    tagBg: 'bg-red-50 text-red-700 border-red-100',
    sparkStroke: '#fca5a5',
    sparkFill: 'rgba(252, 165, 165, 0.15)',
    icon: TrendingDown,
    iconColor: 'text-red-200',
    confidenceBg: 'bg-red-500/30',
    insightBorder: 'border-red-100',
    insightBg: 'bg-red-50/50',
  },
  neutral: {
    bg: 'bg-gradient-to-br from-amber-500 to-orange-600',
    accentBg: 'bg-amber-500/20',
    deltaBg: 'bg-white/20 text-white',
    tagBg: 'bg-amber-50 text-amber-700 border-amber-100',
    sparkStroke: '#fcd34d',
    sparkFill: 'rgba(252, 211, 77, 0.15)',
    icon: Zap,
    iconColor: 'text-amber-200',
    confidenceBg: 'bg-amber-500/30',
    insightBorder: 'border-amber-100',
    insightBg: 'bg-amber-50/50',
  },
  positive: {
    bg: 'bg-gradient-to-br from-emerald-600 to-teal-700',
    accentBg: 'bg-emerald-500/20',
    deltaBg: 'bg-white/20 text-white',
    tagBg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    sparkStroke: '#6ee7b7',
    sparkFill: 'rgba(110, 231, 183, 0.15)',
    icon: TrendingUp,
    iconColor: 'text-emerald-200',
    confidenceBg: 'bg-emerald-500/30',
    insightBorder: 'border-emerald-100',
    insightBg: 'bg-emerald-50/50',
  },
};

const sparklinePath = (values: number[]) => {
  const width = 200;
  const height = 50;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * (height - 4) - 2;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
};

const sparklineAreaPath = (values: number[]) => {
  const line = sparklinePath(values);
  const width = 200;
  const height = 50;
  return `${line} L${width},${height} L0,${height} Z`;
};

export const AIInsightCards = () => {
  const { t } = useLanguage();
  const [insights, setInsights] = useState<Insight[]>(FALLBACK_INSIGHTS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';

    fetch(`${API_BASE_URL}/api/sentiment/ai-insights`)
      .then((res) => {
        if (!res.ok) throw new Error(`API ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!cancelled && data.success && data.insights?.length >= 3) {
          setInsights(data.insights);
        }
      })
      .catch((err) => {
        console.warn('AI insights fetch failed, trying cached data:', err);
        if ((CACHED_AI_INSIGHTS as any).insights?.length >= 3) {
          console.warn('[Cache] Using cached data for AIInsightCards');
          if (!cancelled) setInsights((CACHED_AI_INSIGHTS as any).insights);
        } else {
          console.warn('[Cache] Cached data insufficient, keeping FALLBACK_INSIGHTS');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  return (
    <section className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--gov-navy)] shadow-md">
          <BrainCircuit className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-[var(--gov-navy)]">{t('AI Insight Highlights')}</h2>
          <p className="text-xs text-[var(--gov-muted)]">
            {t('Real-time sentiment intelligence across Delhi constituencies')}
            {loading && <Loader2 className="ml-2 inline h-3 w-3 animate-spin" />}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {insights.map((insight, index) => {
          const config = severityConfig[insight.severity];
          const Icon = config.icon;

          return (
            <motion.article
              key={insight.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="group overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
            >
              {/* Colored header with sparkline */}
              <div className={`relative overflow-hidden px-5 pb-4 pt-5 ${config.bg}`}>
                {/* Background decoration */}
                <svg className="absolute right-0 top-0 h-full w-2/3 pointer-events-none opacity-[0.12]" viewBox="0 0 300 200" fill="none">
                  <circle cx="230" cy="40" r="80" fill="#fff" />
                  <circle cx="270" cy="120" r="50" fill="#fff" />
                  <circle cx="180" cy="160" r="35" fill="#fff" />
                </svg>

                <div className="relative z-10">
                  {/* Top row: badge + confidence */}
                  <div className="mb-3 flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1.5 rounded-full ${config.deltaBg} px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-sm`}>
                      <Icon className="h-3 w-3" />
                      {insight.trendLabel}
                    </span>
                    <span className={`rounded-full ${config.confidenceBg} px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm`}>
                      {insight.confidence}% {t('confidence')}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="mb-1 text-[15px] font-bold leading-tight text-white">
                    {insight.title}
                  </h3>

                  {/* Delta */}
                  <div className="mb-3 flex items-center gap-1.5">
                    {insight.severity === 'positive' ? (
                      <ArrowUpRight className="h-4 w-4 text-emerald-200" />
                    ) : insight.severity === 'negative' ? (
                      <ArrowDownRight className="h-4 w-4 text-red-200" />
                    ) : (
                      <Zap className="h-4 w-4 text-amber-200" />
                    )}
                    <span className="text-sm font-semibold text-white/90">{insight.trendDelta} {t('change')}</span>
                  </div>

                  {/* Sparkline */}
                  <svg viewBox="0 0 200 50" className="h-10 w-full" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient id={`grad-${index}`} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor={config.sparkStroke} stopOpacity="0.4" />
                        <stop offset="100%" stopColor={config.sparkStroke} stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d={sparklineAreaPath(insight.sparkline)} fill={`url(#grad-${index})`} />
                    <path d={sparklinePath(insight.sparkline)} fill="none" stroke={config.sparkStroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    {/* End dot */}
                    {(() => {
                      const vals = insight.sparkline;
                      const last = vals[vals.length - 1];
                      const min = Math.min(...vals);
                      const max = Math.max(...vals);
                      const range = Math.max(max - min, 1);
                      const x = 200;
                      const y = 50 - ((last - min) / range) * 46 - 2;
                      return <circle cx={x} cy={y} r="4" fill={config.sparkStroke} stroke="white" strokeWidth="2" />;
                    })()}
                  </svg>
                </div>
              </div>

              {/* Body */}
              <div className="px-5 py-4">
                {/* Tags */}
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {insight.regions.map((region) => (
                    <span
                      key={region}
                      className="inline-flex items-center gap-1 rounded-md border border-blue-100 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700"
                    >
                      <MapPin className="h-3 w-3" />
                      {region}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1 rounded-md border border-orange-100 bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-700">
                    <Flame className="h-3 w-3" />
                    {insight.keyIssue}
                  </span>
                </div>

                {/* AI Insight */}
                <div className={`mb-3 rounded-lg border ${config.insightBorder} ${config.insightBg} p-3`}>
                  <div className="mb-1 flex items-center gap-1.5">
                    <BrainCircuit className="h-3.5 w-3.5 text-[var(--gov-navy)]" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--gov-navy)]">{t('AI Insight')}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--gov-text)]">{insight.summary}</p>
                </div>

                {/* Recommendation */}
                <div className="rounded-lg border border-[var(--gov-border)] bg-[var(--gov-bg)] p-3">
                  <div className="mb-1 flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5 text-[var(--gov-saffron)]" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--gov-saffron)]">{t('Recommendation')}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--gov-text)]">{insight.recommendation}</p>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
};
