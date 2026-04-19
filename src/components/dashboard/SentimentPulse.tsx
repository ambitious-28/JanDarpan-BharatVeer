import { motion } from 'framer-motion';
import { Activity, MessageSquare, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

interface PulseData {
  sentiment: number;
  volume: number;
  trending: string;
}

export const SentimentPulse = () => {
  const { t } = useLanguage();
  const [pulseData, setPulseData] = useState<PulseData>({
    sentiment: 72,
    volume: 15420,
    trending: 'Infrastructure Development',
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setPulseData((prev) => ({
        sentiment: Math.max(50, Math.min(90, prev.sentiment + (Math.random() - 0.5) * 5)),
        volume: Math.floor(prev.volume + (Math.random() - 0.5) * 500),
        trending: prev.trending,
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Activity className="w-6 h-6 text-orange-500" />
          {t('Real-Time Sentiment Pulse')}
        </h3>
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-3 h-3 bg-green-500 rounded-full"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="mb-2 text-gray-600 text-sm font-medium">{t('Sentiment Score')}</div>
          <motion.div
            key={pulseData.sentiment}
            initial={{ scale: 1.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative"
          >
            <div className="text-4xl font-bold text-green-600">
              {pulseData.sentiment.toFixed(1)}
            </div>
            <div className="text-sm text-gray-500">/ 100</div>
            <motion.div
              className="absolute -inset-2 bg-green-500 rounded-full opacity-20"
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </motion.div>
        </div>

        <div className="text-center border-l border-r border-gray-200 px-2">
          <div className="mb-2 text-gray-600 text-sm font-medium flex items-center justify-center gap-1">
            <MessageSquare className="w-4 h-4" />
            {t('Discussion Volume')}
          </div>
          <motion.div
            key={pulseData.volume}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-3xl font-bold text-blue-600"
          >
            {pulseData.volume.toLocaleString()}
          </motion.div>
          <div className="text-sm text-gray-500">{t('mentions/hour')}</div>
        </div>

        <div className="text-center">
          <div className="mb-2 text-gray-600 text-sm font-medium flex items-center justify-center gap-1">
            <TrendingUp className="w-4 h-4" />
            {t('Top Issue')}
          </div>
          <div className="text-sm font-semibold text-orange-600 line-clamp-2">
            {t(pulseData.trending)}
          </div>
          <motion.div
            animate={{ x: [0, 5, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="mt-2 text-xs text-green-600 font-medium"
          >
            ↑ {t('Trending')}
          </motion.div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          { label: 'North Zone', value: 68, color: 'bg-yellow-500' },
          { label: 'Central Zone', value: 82, color: 'bg-green-500' },
          { label: 'South Zone', value: 71, color: 'bg-green-400' },
        ].map((zone, i) => (
          <div key={zone.label} className="bg-gray-50 rounded-lg p-3">
            <div className="text-xs text-gray-600 mb-2">{t(zone.label)}</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${zone.value}%` }}
                  transition={{ delay: i * 0.2, duration: 1 }}
                  className={`h-full ${zone.color}`}
                />
              </div>
              <span className="text-xs font-bold text-gray-700">{zone.value}%</span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};
