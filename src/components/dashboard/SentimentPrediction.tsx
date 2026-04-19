import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Target, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const forecastData = [
  { day: 'Mon', actual: 68, predicted: 68, confidence: 0 },
  { day: 'Tue', actual: 70, predicted: 70, confidence: 0 },
  { day: 'Wed', actual: 67, predicted: 67, confidence: 0 },
  { day: 'Thu', actual: 72, predicted: 72, confidence: 0 },
  { day: 'Fri', actual: 71, predicted: 71, confidence: 0 },
  { day: 'Sat', actual: null, predicted: 73, confidence: 3 },
  { day: 'Sun', actual: null, predicted: 75, confidence: 4 },
  { day: 'Mon+', actual: null, predicted: 77, confidence: 5 },
  { day: 'Tue+', actual: null, predicted: 76, confidence: 6 },
  { day: 'Wed+', actual: null, predicted: 78, confidence: 7 },
];

export const SentimentPrediction = () => {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Target className="w-6 h-6 text-orange-500" />
          {t('Sentiment Forecast')}
        </h3>
        <div className="flex items-center gap-2 text-sm">
          <div className="w-3 h-3 bg-blue-500 rounded-full" />
          <span className="text-gray-600">{t('Actual')}</span>
          <div className="w-3 h-3 bg-orange-500 rounded-full ml-3" />
          <span className="text-gray-600">{t('Predicted')}</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={forecastData}>
          <defs>
            <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px' }} />
          <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} domain={[60, 85]} />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}
          />
          <Area
            type="monotone"
            dataKey="actual"
            stroke="#3b82f6"
            strokeWidth={3}
            fill="url(#colorActual)"
            name="Actual Sentiment"
            dot={{ fill: '#3b82f6', r: 4 }}
          />
          <Area
            type="monotone"
            dataKey="predicted"
            stroke="#f97316"
            strokeWidth={3}
            strokeDasharray="5 5"
            fill="url(#colorPredicted)"
            name="Predicted Sentiment"
            dot={{ fill: '#f97316', r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>

      <div className="mt-6 grid grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200"
        >
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            <span className="text-xs text-gray-600 font-medium">{t('7-Day Trend')}</span>
          </div>
          <div className="text-2xl font-bold text-green-600">+8.2%</div>
          <div className="text-xs text-gray-600">{t('Expected Growth')}</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200"
        >
          <div className="text-xs text-gray-600 font-medium mb-2">{t('Confidence Level')}</div>
          <div className="text-2xl font-bold text-blue-600">87%</div>
          <div className="text-xs text-gray-600">{t('Model Accuracy')}</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200"
        >
          <div className="text-xs text-gray-600 font-medium mb-2">{t('Peak Forecast')}</div>
          <div className="text-2xl font-bold text-orange-600">78%</div>
          <div className="text-xs text-gray-600">{t('Wed+ Expected')}</div>
        </motion.div>
      </div>
    </motion.div>
  );
};
