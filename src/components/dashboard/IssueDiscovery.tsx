import { motion } from 'framer-motion';
import { Lightbulb, TrendingUp, TrendingDown, MessageSquare } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Issue {
  name: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  volume: number;
  trend: number;
  priority: 'high' | 'medium' | 'low';
}

const issues: Issue[] = [
  { name: 'Unemployment', sentiment: 'negative', volume: 8420, trend: -15, priority: 'high' },
  { name: 'Electricity Prices', sentiment: 'negative', volume: 6230, trend: -22, priority: 'high' },
  { name: 'Road Infrastructure', sentiment: 'positive', volume: 5140, trend: 18, priority: 'medium' },
  { name: 'Public Transport', sentiment: 'neutral', volume: 4890, trend: -5, priority: 'medium' },
  { name: 'Inflation', sentiment: 'negative', volume: 7650, trend: -28, priority: 'high' },
  { name: 'Healthcare Access', sentiment: 'positive', volume: 3420, trend: 12, priority: 'low' },
];

export const IssueDiscovery = () => {
  const { t } = useLanguage();
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-green-500';
      case 'negative': return 'bg-red-500';
      default: return 'bg-yellow-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'border-red-400 bg-red-50';
      case 'medium': return 'border-yellow-400 bg-yellow-50';
      default: return 'border-green-400 bg-green-50';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Lightbulb className="w-6 h-6 text-orange-500" />
          {t('AI Issue Discovery')}
        </h3>
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          className="w-2 h-2 border-2 border-orange-500 border-t-transparent rounded-full"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {issues.map((issue, index) => (
          <motion.div
            key={issue.name}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className={`relative overflow-hidden rounded-lg border-2 ${getPriorityColor(issue.priority)} p-4 cursor-pointer`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="font-semibold text-gray-800 mb-1">{t(issue.name)}</div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MessageSquare className="w-4 h-4" />
                  <span>{issue.volume.toLocaleString()} {t('mentions')}</span>
                </div>
              </div>
              <motion.div
                className={`w-3 h-3 rounded-full ${getSentimentColor(issue.sentiment)}`}
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className={`flex items-center gap-1 text-sm font-medium ${
                issue.trend > 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {issue.trend > 0 ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <span>{Math.abs(issue.trend)}%</span>
              </div>
              <div className={`px-2 py-1 rounded text-xs font-medium ${
                issue.priority === 'high' ? 'bg-red-200 text-red-800' :
                issue.priority === 'medium' ? 'bg-yellow-200 text-yellow-800' :
                'bg-green-200 text-green-800'
              }`}>
                {issue.priority.toUpperCase()}
              </div>
            </div>

            <motion.div
              className={`absolute bottom-0 left-0 right-0 h-1 ${getSentimentColor(issue.sentiment)}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: index * 0.1 + 0.3, duration: 0.5 }}
              style={{ transformOrigin: 'left' }}
            />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
