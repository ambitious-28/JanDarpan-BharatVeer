import { motion } from 'framer-motion';
import { Calendar, TrendingUp, TrendingDown, Mic, FileText, Users } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Event {
  id: number;
  type: 'speech' | 'rally' | 'policy';
  title: string;
  date: string;
  beforeSentiment: number;
  afterSentiment: number;
  icon: React.ElementType;
}

const events: Event[] = [
  {
    id: 1,
    type: 'speech',
    title: 'Employment Policy Speech',
    date: 'Feb 10',
    beforeSentiment: 62,
    afterSentiment: 75,
    icon: Mic,
  },
  {
    id: 2,
    type: 'rally',
    title: 'Central Delhi Rally',
    date: 'Feb 8',
    beforeSentiment: 58,
    afterSentiment: 68,
    icon: Users,
  },
  {
    id: 3,
    type: 'policy',
    title: 'Transport Reform Announcement',
    date: 'Feb 5',
    beforeSentiment: 54,
    afterSentiment: 48,
    icon: FileText,
  },
  {
    id: 4,
    type: 'rally',
    title: 'South Zone Public Meeting',
    date: 'Feb 2',
    beforeSentiment: 60,
    afterSentiment: 71,
    icon: Users,
  },
];

export const EventTracker = () => {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-orange-500" />
          {t('Political Event Impact Tracker')}
        </h3>
      </div>

      <div className="relative">
        <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-orange-500 via-orange-400 to-orange-300" />

        <div className="space-y-6">
          {events.map((event, index) => {
            const Icon = event.icon;
            const change = event.afterSentiment - event.beforeSentiment;
            const isPositive = change > 0;

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.15 }}
                className="relative pl-20"
              >
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  className="absolute left-4 top-0 w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg z-10"
                >
                  <Icon className="w-4 h-4 text-white" />
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02, x: 5 }}
                  className="bg-gradient-to-r from-gray-50 to-white rounded-lg p-4 border-2 border-gray-200 hover:border-orange-300 transition-all shadow-md"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-bold text-gray-800 mb-1">{event.title}</h4>
                      <div className="text-sm text-gray-600">{event.date}</div>
                    </div>
                    <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-bold ${
                      isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      {isPositive ? '+' : ''}{change}%
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                      <div className="text-xs text-gray-600 mb-1">{t('Before Event')}</div>
                      <div className="text-2xl font-bold text-blue-600">{event.beforeSentiment}%</div>
                    </div>
                    <div className={`rounded-lg p-3 border ${
                      isPositive ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                    }`}>
                      <div className="text-xs text-gray-600 mb-1">{t('After Event')}</div>
                      <div className={`text-2xl font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                        {event.afterSentiment}%
                      </div>
                    </div>
                  </div>

                  <motion.div
                    className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.15 + 0.3 }}
                  >
                    <motion.div
                      className={`h-full ${isPositive ? 'bg-green-500' : 'bg-red-500'}`}
                      initial={{ width: `${event.beforeSentiment}%` }}
                      animate={{ width: `${event.afterSentiment}%` }}
                      transition={{ delay: index * 0.15 + 0.5, duration: 1 }}
                    />
                  </motion.div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
