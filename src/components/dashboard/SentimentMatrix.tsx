import { motion } from 'framer-motion';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis } from 'recharts';
import { Grid2x2 as Grid } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const data = [
  { issue: 'Jobs', frequency: 85, sentiment: 35, impact: 400 },
  { issue: 'Roads', frequency: 55, sentiment: 65, impact: 250 },
  { issue: 'Parks', frequency: 25, sentiment: 70, impact: 120 },
  { issue: 'Electricity', frequency: 72, sentiment: 28, impact: 350 },
  { issue: 'Transport', frequency: 62, sentiment: 45, impact: 280 },
  { issue: 'Healthcare', frequency: 48, sentiment: 72, impact: 220 },
  { issue: 'Education', frequency: 58, sentiment: 52, impact: 260 },
  { issue: 'Inflation', frequency: 78, sentiment: 22, impact: 380 },
];

export const SentimentMatrix = () => {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Grid className="w-6 h-6 text-orange-500" />
          {t('Sentiment vs Issue Impact Matrix')}
        </h3>
      </div>

      <ResponsiveContainer width="100%" height={400}>
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number"
            dataKey="frequency"
            name="Discussion Frequency"
            stroke="#6b7280"
            label={{ value: 'Discussion Frequency →', position: 'insideBottom', offset: -10 }}
          />
          <YAxis
            type="number"
            dataKey="sentiment"
            name="Sentiment Score"
            stroke="#6b7280"
            label={{ value: '← Sentiment Score', angle: -90, position: 'insideLeft' }}
          />
          <ZAxis type="number" dataKey="impact" range={[100, 400]} />
          <Tooltip
            cursor={{ strokeDasharray: '3 3' }}
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-lg">
                    <div className="font-bold text-gray-800 mb-2">{data.issue}</div>
                    <div className="text-sm space-y-1">
                      <div className="text-gray-600">Frequency: <span className="font-semibold">{data.frequency}</span></div>
                      <div className="text-gray-600">Sentiment: <span className="font-semibold">{data.sentiment}%</span></div>
                      <div className="text-gray-600">Impact: <span className="font-semibold">{data.impact}</span></div>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Scatter
            name="Issues"
            data={data}
            fill="#f97316"
            shape={(props: any) => {
              const { cx, cy, payload } = props;
              const getColor = (sentiment: number) => {
                if (sentiment >= 60) return '#10b981';
                if (sentiment >= 40) return '#f59e0b';
                return '#ef4444';
              };
              return (
                <g>
                  <motion.circle
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: Math.random() * 0.5 }}
                    cx={cx}
                    cy={cy}
                    r={Math.sqrt(payload.impact) / 3}
                    fill={getColor(payload.sentiment)}
                    opacity={0.7}
                    stroke="#fff"
                    strokeWidth={2}
                  />
                  <text
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#fff"
                  >
                    {payload.issue}
                  </text>
                </g>
              );
            }}
          />
        </ScatterChart>
      </ResponsiveContainer>

      <div className="mt-6 flex items-center justify-center gap-8 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500 rounded-full" />
          <span className="text-gray-600">{t('Positive Sentiment')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-500 rounded-full" />
          <span className="text-gray-600">{t('Neutral Sentiment')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded-full" />
          <span className="text-gray-600">{t('Negative Sentiment')}</span>
        </div>
      </div>
    </motion.div>
  );
};
