import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const data = [
  { date: 'Jan 1', positive: 65, negative: 20, neutral: 15 },
  { date: 'Jan 5', positive: 68, negative: 18, neutral: 14 },
  { date: 'Jan 10', positive: 62, negative: 25, neutral: 13 },
  { date: 'Jan 15', positive: 70, negative: 17, neutral: 13 },
  { date: 'Jan 20', positive: 73, negative: 15, neutral: 12 },
  { date: 'Jan 25', positive: 69, negative: 19, neutral: 12 },
  { date: 'Jan 30', positive: 75, negative: 14, neutral: 11 },
  { date: 'Feb 5', positive: 72, negative: 16, neutral: 12 },
  { date: 'Feb 10', positive: 78, negative: 13, neutral: 9 },
  { date: 'Feb 15', positive: 67, negative: 18, neutral: 15 },
];

export const SentimentTrendChart = () => {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-orange-500" />
          {t('Sentiment Trend Analysis')}
        </h3>
        <div className="flex gap-2">
          {['7D', '30D', '90D', 'All'].map((period) => (
            <motion.button
              key={period}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                period === '30D'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {period}
            </motion.button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="date"
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
            label={{ value: 'Sentiment %', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="positive"
            stroke="#10b981"
            strokeWidth={3}
            dot={{ fill: '#10b981', r: 4 }}
            activeDot={{ r: 6 }}
            name="Positive"
          />
          <Line
            type="monotone"
            dataKey="negative"
            stroke="#ef4444"
            strokeWidth={3}
            dot={{ fill: '#ef4444', r: 4 }}
            activeDot={{ r: 6 }}
            name="Negative"
          />
          <Line
            type="monotone"
            dataKey="neutral"
            stroke="#f59e0b"
            strokeWidth={3}
            dot={{ fill: '#f59e0b', r: 4 }}
            activeDot={{ r: 6 }}
            name="Neutral"
          />
        </LineChart>
      </ResponsiveContainer>

      <div className="mt-6 grid grid-cols-3 gap-4 pt-4 border-t border-gray-200">
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">+12%</div>
          <div className="text-sm text-gray-600">{t('Positive Growth')}</div>
        </div>
        <div className="text-center border-l border-r border-gray-200">
          <div className="text-2xl font-bold text-red-600">-5%</div>
          <div className="text-sm text-gray-600">{t('Negative Decline')}</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">2.4K</div>
          <div className="text-sm text-gray-600">{t('New Responses')}</div>
        </div>
      </div>
    </motion.div>
  );
};
