import { motion } from 'framer-motion';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import { Target } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const data = [
  { issue: 'Unemployment', value: 85, fullMark: 100 },
  { issue: 'Inflation', value: 78, fullMark: 100 },
  { issue: 'Infrastructure', value: 62, fullMark: 100 },
  { issue: 'Education', value: 45, fullMark: 100 },
  { issue: 'Healthcare', value: 58, fullMark: 100 },
  { issue: 'Transport', value: 52, fullMark: 100 },
];

export const IssueRadar = () => {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.4 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Target className="w-6 h-6 text-orange-500" />
          {t('Issue Impact Radar')}
        </h3>
        <div className="flex items-center gap-2 text-sm">
          <div className="w-3 h-3 bg-orange-500 rounded-full" />
          <span className="text-gray-600">{t('Discussion Intensity')}</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={350}>
        <RadarChart data={data}>
          <PolarGrid stroke="#e5e7eb" />
          <PolarAngleAxis
            dataKey="issue"
            tick={{ fill: '#4b5563', fontSize: 12, fontWeight: 600 }}
          />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#9ca3af', fontSize: 10 }} />
          <Radar
            name="Impact Score"
            dataKey="value"
            stroke="#f97316"
            fill="#f97316"
            fillOpacity={0.6}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}
          />
        </RadarChart>
      </ResponsiveContainer>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {data.slice(0, 3).map((item, i) => (
          <motion.div
            key={item.issue}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 + i * 0.1 }}
            className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-3 border border-orange-200"
          >
            <div className="text-xs text-gray-600 mb-1">{t(item.issue)}</div>
            <div className="text-2xl font-bold text-orange-600">{item.value}</div>
            <div className="text-xs text-gray-500">{t('Impact Score')}</div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
