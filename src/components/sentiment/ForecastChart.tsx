import { useMemo } from 'react';
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { useLanguage } from '../../i18n/LanguageContext';

interface HistoricalDataPoint {
  date: string;
  sentiment_score: number;
  positive: number;
  neutral: number;
  negative: number;
}

interface ForecastDataPoint {
  day: number;
  date: string;
  predicted: number;
  upper_bound: number;
  lower_bound: number;
  confidence: number;
}

interface ForecastChartProps {
  historical: HistoricalDataPoint[];
  forecasts: ForecastDataPoint[];
  currentScore: number;
}

export const ForecastChart = ({ historical, forecasts, currentScore }: ForecastChartProps) => {
  const { t, currentLanguage } = useLanguage();
  // Combine historical and forecast data for the chart
  const chartData = useMemo(() => {
    const data: Array<{
      date: string;
      label: string;
      historical?: number;
      predicted?: number;
      upper_bound?: number;
      lower_bound?: number;
      confidence?: number;
      type: 'historical' | 'forecast';
    }> = [];

    // Add historical data
    historical.forEach((point) => {
      const dateObj = new Date(point.date);
      data.push({
        date: point.date,
        label: dateObj.toLocaleDateString(currentLanguage, { month: 'short', day: 'numeric' }),
        historical: point.sentiment_score,
        type: 'historical',
      });
    });

    // Add forecast data
    forecasts.forEach((point) => {
      const dateObj = new Date(point.date);
      data.push({
        date: point.date,
        label: dateObj.toLocaleDateString(currentLanguage, { month: 'short', day: 'numeric' }),
        predicted: point.predicted,
        upper_bound: point.upper_bound,
        lower_bound: point.lower_bound,
        confidence: point.confidence,
        type: 'forecast',
      });
    });

    return data;
  }, [historical, forecasts, currentLanguage]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0]?.payload;
    const isHistorical = data?.type === 'historical';

    return (
      <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
        <p className="mb-1 text-sm font-semibold text-gray-700">{label}</p>
        {isHistorical ? (
          <p className="text-sm">
            <span className="font-medium text-indigo-600">{t('Score')}:</span>{' '}
            <span className="font-bold">{data.historical}</span>
          </p>
        ) : (
          <>
            <p className="text-sm">
              <span className="font-medium text-emerald-600">{t('Predicted')}:</span>{' '}
              <span className="font-bold">{data.predicted}</span>
            </p>
            <p className="text-xs text-gray-500">
              {t('Range')}: {data.lower_bound} - {data.upper_bound}
            </p>
            <p className="text-xs text-gray-500">
              {t('Confidence')}: {data.confidence}%
            </p>
          </>
        )}
      </div>
    );
  };

  // Find the transition point (last historical date)
  const transitionIndex = historical.length;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">{t('Sentiment Forecast')}</h3>
          <p className="text-sm text-gray-500">
            {historical.length} {t('days historical')} + {forecasts.length} {t('days predicted')}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="h-0.5 w-4 bg-indigo-600" />
            <span className="text-gray-600">{t('Historical')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-0.5 w-4 border-t-2 border-dashed border-emerald-500" />
            <span className="text-gray-600">{t('Forecast')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-4 rounded bg-emerald-100" />
            <span className="text-gray-600">{t('Confidence')}</span>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="confidenceBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />

          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />

          <YAxis
            domain={[0, 900]}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
            ticks={[0, 200, 400, 600, 800]}
          />

          <Tooltip content={<CustomTooltip />} />

          {/* Reference lines for score zones */}
          <ReferenceLine y={400} stroke="#ef4444" strokeDasharray="5 5" strokeOpacity={0.5} />
          <ReferenceLine y={600} stroke="#22c55e" strokeDasharray="5 5" strokeOpacity={0.5} />

          {/* Confidence band (area between upper and lower bounds) */}
          <Area
            type="monotone"
            dataKey="upper_bound"
            stroke="none"
            fill="url(#confidenceBand)"
            fillOpacity={1}
          />
          <Area
            type="monotone"
            dataKey="lower_bound"
            stroke="none"
            fill="#ffffff"
            fillOpacity={1}
          />

          {/* Historical line */}
          <Line
            type="monotone"
            dataKey="historical"
            stroke="#4f46e5"
            strokeWidth={2.5}
            dot={{ fill: '#4f46e5', strokeWidth: 0, r: 3 }}
            activeDot={{ r: 5, fill: '#4f46e5' }}
            connectNulls={false}
          />

          {/* Forecast line */}
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#10b981"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={{ fill: '#10b981', strokeWidth: 0, r: 3 }}
            activeDot={{ r: 5, fill: '#10b981' }}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Score zone legend */}
      <div className="mt-3 flex items-center justify-center gap-6 text-xs text-gray-500">
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-red-400" />
          <span>{t('Crisis')} (&lt;400)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-amber-400" />
          <span>{t('Mixed')} (400-600)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-green-400" />
          <span>{t('Positive')} (&gt;600)</span>
        </div>
      </div>
    </div>
  );
};

export default ForecastChart;
