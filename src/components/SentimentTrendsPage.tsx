import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  TrendingUp,
  Loader2,
  AlertCircle,
  CalendarRange,
  MapPin,
  TrendingDown,
  Minus,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import CACHED_FORECAST from '@/data/cache/forecast-delhi.json';
import { ForecastChart } from './sentiment/ForecastChart';
import { PredictionSummaryNarrative, TrendIndicators } from './sentiment/TrendIndicators';
import { RiskAlerts } from './sentiment/RiskAlerts';
import { SourceBreakdown } from './sentiment/SourceBreakdown';
import { CurrentSentimentCard } from './sentiment/CurrentSentimentCard';
import {
  SentimentIntelligenceSidebarNavigation,
  type SentimentIntelligenceSection,
} from './sentiment/SentimentIntelligenceSidebarNavigation';

// Delhi Districts for location filtering
const DELHI_DISTRICTS = [
  'All Delhi',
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
];

// Time range options
const TIME_RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 3 months' },
];

// Intelligence signals (these would ideally come from API in future)
const INTELLIGENCE_SIGNALS = [
  { text: 'Unemployment discussions increased by 18% in the last month', trend: 'up' as const, district: 'All Delhi' },
  { text: 'Electricity price complaints trending in South Delhi and West Delhi', trend: 'up' as const, district: 'South Delhi' },
  { text: 'Transport infrastructure debate growing in East Delhi', trend: 'neutral' as const, district: 'East Delhi' },
  { text: 'Women safety concerns rising in North Delhi constituencies', trend: 'up' as const, district: 'North Delhi' },
  { text: 'Water crisis discussions steady across all districts', trend: 'neutral' as const, district: 'All Delhi' },
];

// API Response types
interface HistoricalDataPoint {
  date: string;
  sentiment_score: number;
  positive: number;
  neutral: number;
  negative: number;
  total_mentions: number;
  sources: {
    news: number;
    youtube: number;
    twitter: number;
    instagram: number;
  };
}

interface ForecastPoint {
  day: number;
  date: string;
  predicted: number;
  upper_bound: number;
  lower_bound: number;
  confidence: number;
}

interface TrendData {
  direction: 'positive' | 'negative' | 'stable';
  velocity: string;
  weekly_change: string;
  daily_change: string;
}

interface VolatilityData {
  level: 'low' | 'medium' | 'high';
  value: string;
  std_dev: string;
}

interface RiskAlert {
  type: string;
  severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
  message: string;
  recommendation: string;
}

interface ForecastResponse {
  success: boolean;
  data_mode: 'full' | 'fallback' | 'limited';
  data_note: string | null;
  query: string;
  district: string;
  generated_at: string;
  data_points: number;
  source_breakdown: {
    news: number;
    youtube: number;
    twitter: number;
    instagram: number;
    total: number;
  };
  historical: HistoricalDataPoint[];
  current_score: number;
  forecasts: ForecastPoint[];
  trend: TrendData | null;
  volatility: VolatilityData | null;
  risk_alerts: RiskAlert[];
  model: {
    name: string;
    alpha: number;
    beta: number;
    data_points: number;
  } | null;
  error?: string;
  message?: string;
}

const TRENDING_TOPICS = [
  'Unemployment',
  'Electricity Prices',
  'Women Safety',
  'Farmers Protest',
  'Transport Infrastructure',
  'Water Crisis',
  'Healthcare',
];

export const SentimentTrendsPage = () => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [timeRange, setTimeRange] = useState('30');
  const [district, setDistrict] = useState('All Delhi');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forecastData, setForecastData] = useState<ForecastResponse | null>(null);
  const [activeQuery, setActiveQuery] = useState('');
  const [activeSection, setActiveSection] = useState<SentimentIntelligenceSection>('search');

  const hasData = Boolean(forecastData);

  // Filter intelligence signals by selected district
  const filteredSignals = INTELLIGENCE_SIGNALS.filter(
    (signal) => district === 'All Delhi' || signal.district === district || signal.district === 'All Delhi'
  );

  // Fetch forecast data from API
  const fetchForecast = async (query: string) => {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setActiveQuery(query.trim());

    try {
      const params = new URLSearchParams({
        q: query.trim(),
        history: timeRange,
        forecast: '14',
      });
      if (district && district !== 'All Delhi') {
        params.append('district', district);
      }

      const response = await fetch(`http://localhost:3002/api/sentiment/forecast?${params.toString()}`);
      const data: ForecastResponse = await response.json();

      setForecastData(data);
      setError(null);
      setActiveSection('trendForecast');
    } catch {
      console.warn('[Cache] Using cached forecast data');
      setForecastData(CACHED_FORECAST as unknown as ForecastResponse);
      setError(null);
      setActiveSection('trendForecast');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchForecast(searchQuery);
  };

  const handleQuickTopic = (topic: string) => {
    setSearchQuery(topic);
    fetchForecast(topic);
  };

  const renderIntelligenceSignalsBlock = (title = t('Recent Intelligence Signals')) => (
    <div className="mt-6 w-full text-left">
      <h3 className="text-base font-semibold text-[var(--gov-navy)]">{title}</h3>
      <p className="mt-0.5 text-xs text-[var(--gov-muted)]">{t('Context signals for Delhi narrative monitoring.')}</p>
      <div className="mt-3 space-y-2">
        {filteredSignals.map((signal, idx) => (
          <div key={idx} className="flex items-center gap-3 rounded-xl border border-[var(--gov-border)] bg-white/70 px-4 py-3">
            {signal.trend === 'up' ? (
              <TrendingUp className="h-4 w-4 shrink-0 text-emerald-500" />
            ) : signal.trend === 'neutral' ? (
              <Minus className="h-4 w-4 shrink-0 text-gray-400" />
            ) : (
              <TrendingDown className="h-4 w-4 shrink-0 text-red-500" />
            )}
            <span className="text-sm text-[var(--gov-text)]">{t(signal.text)}</span>
            <span className="ml-auto shrink-0 rounded-full bg-[var(--gov-soft)] px-2 py-0.5 text-xs text-[var(--gov-muted)]">
              {t(signal.district)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderLoading = () => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-[var(--gov-border)] bg-white/80 p-12"
    >
      <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
      <p className="mt-4 text-lg font-medium text-[var(--gov-navy)]">{t('Generating forecast...')}</p>
      <p className="text-sm text-[var(--gov-muted)]">{t('Analyzing historical sentiment data')}</p>
    </motion.div>
  );

  const renderError = () => (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center"
    >
      <AlertCircle className="mx-auto h-12 w-12 text-amber-500" />
      <h3 className="mt-4 text-lg font-semibold text-amber-800">
        {error?.includes('Insufficient') ? t('Not Enough Data') : t('Error')}
      </h3>
      <p className="mt-2 text-sm text-amber-700">{error ? t(error) : ''}</p>
      <p className="mt-2 text-xs text-amber-600">
        {t('Try a different search term or wait for more data to be collected.')}
      </p>
    </motion.div>
  );

  const renderSearchSection = () => (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-5xl py-6"
    >
      <div className="text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200/60 bg-indigo-50/60 px-3 py-1 text-xs font-semibold text-indigo-700">
          <Sparkles className="h-3.5 w-3.5" />
          {t('Sentiment Intelligence')}
        </p>
        <h1 className="mt-4 text-[32px] font-bold leading-tight text-[var(--gov-navy)] sm:text-[36px]">
          {t('Topic & forecast intelligence')}
        </h1>
        <p className="mx-auto mt-2 max-w-3xl text-base text-[#6b7280]">
          {t('Search a policy issue, campaign topic, or political keyword. Choose a time window and Delhi district, then analyze to load a 14-day sentiment forecast with source mix and risk signals.')}
        </p>
      </div>

      {hasData && forecastData && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-[var(--gov-muted)]">{t('Loaded:')}</span>
          <span className="rounded-full bg-indigo-100 px-3 py-1 font-semibold text-indigo-800">&quot;{forecastData.query}&quot;</span>
          <button
            type="button"
            onClick={() => {
              setForecastData(null);
              setActiveQuery('');
              setActiveSection('search');
            }}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            {t('Clear results')}
          </button>
        </div>
      )}

      <div className="mx-auto mt-8 w-full max-w-4xl space-y-4">
        <p className="text-center text-sm font-medium text-[var(--gov-navy)]">{t('Query & filters')}</p>
        <div className="rounded-2xl bg-white p-3 shadow-lg ring-1 ring-slate-200 transition-all duration-200 focus-within:ring-2 focus-within:ring-blue-400/60">
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-12 lg:col-span-5">
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--gov-muted)]">
                {t('Search topic')}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder={t('e.g. Water Crisis, BJP, Kejriwal...')}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
            <div className="sm:col-span-6 lg:col-span-3">
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--gov-muted)]">
                {t('Time range')}
              </label>
              <div className="relative">
                <CalendarRange className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-10 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                >
                  {TIME_RANGES.map((range) => (
                    <option key={range.value} value={range.value}>
                      {t(range.label)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
            <div className="sm:col-span-6 lg:col-span-3">
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--gov-muted)]">
                {t('Location')}
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-10 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                >
                  {DELHI_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {t(d)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
            <div className="flex items-end sm:col-span-12 lg:col-span-1">
              <button
                type="button"
                onClick={handleSearch}
                disabled={loading || !searchQuery.trim()}
                className="h-12 w-full rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : t('Analyze')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-semibold text-[#334155]">{t('Trending topics:')}</span>
        {TRENDING_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => handleQuickTopic(topic)}
            className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] transition-all ${
              activeQuery === topic
                ? 'border border-indigo-300 bg-indigo-100 font-medium text-indigo-700'
                : 'ei-trending-chip text-[var(--gov-text)]'
            }`}
          >
            {t(topic)}
          </button>
        ))}
      </div>

      {loading && renderLoading()}

      {!loading && !forecastData && !error && (
        <>
          {renderIntelligenceSignalsBlock()}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="mt-8 rounded-2xl border border-dashed border-slate-200 bg-white/50 p-10 text-center"
          >
            <TrendingUp className="mx-auto h-14 w-14 text-slate-300" />
            <h3 className="mt-4 text-lg font-semibold text-[var(--gov-navy)]">{t('Start forecasting')}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--gov-muted)]">
              {t('Enter a topic and tap Analyze to generate a 14-day sentiment forecast. Trend Forecast and Risk Analysis unlock after data loads.')}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {TRENDING_TOPICS.slice(0, 4).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => handleQuickTopic(topic)}
                  className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
                >
                  {t('Try')} &quot;{t(topic)}&quot;
                </button>
              ))}
            </div>
          </motion.div>
        </>
      )}

      {error && !loading && renderError()}
    </motion.section>
  );

  const renderTrendForecastSection = () => {
    if (!hasData || !forecastData) {
      return (
        <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-indigo-500" />
          <h3 className="mt-3 text-lg font-semibold text-[var(--gov-navy)]">{t('Run a search first')}</h3>
          <p className="mt-2 text-sm text-[#475569]">{t('Use Search to enter a topic and analyze. Forecast charts appear here.')}</p>
        </div>
      );
    }

    const fd = forecastData;

    return (
      <div className="space-y-6 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--gov-border)] bg-white/90 px-5 py-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-[var(--gov-muted)]">
              {fd.data_mode === 'full' ? t('Forecasting for:') : t('Sentiment for:')}
            </span>
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-semibold text-indigo-800">
              &quot;{fd.query}&quot;
            </span>
            {fd.district && fd.district !== 'All Delhi' && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800">
                <MapPin className="h-3.5 w-3.5" />
                {t(fd.district)}
              </span>
            )}
            {fd.data_mode === 'fallback' && (
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">{t('Overall Data')}</span>
            )}
            {fd.data_mode === 'limited' && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{t('Limited Data')}</span>
            )}
          </div>
        </motion.div>

        {fd.data_note && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className={`rounded-xl border p-4 ${
              fd.data_mode === 'fallback' ? 'border-blue-200 bg-blue-50' : 'border-amber-200 bg-amber-50'
            }`}
          >
            <p className={`text-sm ${fd.data_mode === 'fallback' ? 'text-blue-800' : 'text-amber-800'}`}>
              {t(fd.data_note)}
            </p>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <SourceBreakdown sources={fd.source_breakdown} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <ForecastChart historical={fd.historical} forecasts={fd.forecasts} currentScore={fd.current_score} />
        </motion.div>

        {fd.historical.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
            <CurrentSentimentCard currentScore={fd.current_score} historical={fd.historical} />
            {fd.forecasts?.length > 0 && (
              <PredictionSummaryNarrative currentScore={fd.current_score} forecasts={fd.forecasts} />
            )}
          </motion.div>
        )}

        {fd.trend && fd.volatility && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
            <TrendIndicators trend={fd.trend} volatility={fd.volatility} />
          </motion.div>
        )}
      </div>
    );
  };

  const renderRiskSection = () => {
    if (!hasData || !forecastData) {
      return (
        <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-indigo-500" />
          <h3 className="mt-3 text-lg font-semibold text-[var(--gov-navy)]">{t('Run a search first')}</h3>
          <p className="mt-2 text-sm text-[#475569]">{t('Risk alerts from your forecast appear here after you analyze a topic.')}</p>
        </div>
      );
    }

    const fd = forecastData;

    return (
      <div className="space-y-8 pb-8">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <RiskAlerts alerts={fd.risk_alerts} />
        </motion.div>
        {renderIntelligenceSignalsBlock(t('Regional intelligence signals'))}
      </div>
    );
  };

  return (
    <div className="ei-page h-[calc(100vh-5rem)] overflow-hidden">
      <div className="flex h-full w-full overflow-hidden">
        <SentimentIntelligenceSidebarNavigation
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          hasData={hasData}
        />

        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
            {activeSection === 'search' && renderSearchSection()}
            {activeSection === 'trendForecast' && renderTrendForecastSection()}
            {activeSection === 'riskAnalysis' && renderRiskSection()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default SentimentTrendsPage;
