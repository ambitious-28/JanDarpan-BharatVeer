import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, TrendingDown, AlertCircle, X } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Alert {
  id: number;
  type: 'critical' | 'warning' | 'info';
  title: string;
  location: string;
  issue: string;
  change: string;
  timestamp: string;
}

const initialAlerts: Alert[] = [
  {
    id: 1,
    type: 'critical',
    title: 'Negative Sentiment Spike Detected',
    location: 'Delhi North',
    issue: 'Electricity Prices',
    change: '+37% negative',
    timestamp: '5 min ago',
  },
  {
    id: 2,
    type: 'warning',
    title: 'Issue Escalation Detected',
    location: 'Rohini Sector 15',
    issue: 'Public Transport',
    change: '+22% negative',
    timestamp: '12 min ago',
  },
  {
    id: 3,
    type: 'critical',
    title: 'Misinformation Trend Detected',
    location: 'Dwarka',
    issue: 'Policy Announcement',
    change: '450 viral posts',
    timestamp: '18 min ago',
  },
  {
    id: 4,
    type: 'info',
    title: 'Positive Trend Emerging',
    location: 'Central Zone',
    issue: 'Infrastructure Development',
    change: '+15% positive',
    timestamp: '25 min ago',
  },
];

export const AlertsPanel = () => {
  const { t } = useLanguage();
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);

  const dismissAlert = (id: number) => {
    setAlerts(alerts.filter(alert => alert.id !== id));
  };

  const getAlertStyle = (type: string) => {
    switch (type) {
      case 'critical':
        return {
          border: 'border-red-400',
          bg: 'bg-red-50',
          icon: 'text-red-600',
          badge: 'bg-red-600',
        };
      case 'warning':
        return {
          border: 'border-yellow-400',
          bg: 'bg-yellow-50',
          icon: 'text-yellow-600',
          badge: 'bg-yellow-600',
        };
      default:
        return {
          border: 'border-blue-400',
          bg: 'bg-blue-50',
          icon: 'text-blue-600',
          badge: 'bg-blue-600',
        };
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <AlertTriangle className="w-6 h-6 text-orange-500" />
          {t('Sentiment Shock Alerts')}
        </h3>
        <motion.div
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex items-center gap-2 text-sm"
        >
          <div className="w-2 h-2 bg-red-500 rounded-full" />
          <span className="text-gray-600 font-medium">{alerts.length} {t('Active')}</span>
        </motion.div>
      </div>

      <AnimatePresence mode="popLayout">
        <div className="space-y-4">
          {alerts.map((alert, index) => {
            const style = getAlertStyle(alert.type);
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -50, height: 0 }}
                animate={{ opacity: 1, x: 0, height: 'auto' }}
                exit={{ opacity: 0, x: 50, height: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`relative overflow-hidden rounded-lg border-2 ${style.border} ${style.bg} p-4`}
              >
                <motion.div
                  className={`absolute top-0 left-0 w-1 h-full ${style.badge}`}
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />

                <div className="pl-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-3 flex-1">
                      <AlertCircle className={`w-5 h-5 mt-0.5 ${style.icon}`} />
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-800 mb-1">{alert.title}</h4>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-gray-600">{t('Location')}: </span>
                            <span className="font-semibold text-gray-800">{alert.location}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">{t('Issue')}: </span>
                            <span className="font-semibold text-gray-800">{alert.issue}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => dismissAlert(alert.id)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </motion.button>
                  </div>

                  <div className="flex items-center justify-between mt-3 pl-8">
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${style.badge} text-white text-sm font-bold`}>
                      <TrendingDown className="w-4 h-4" />
                      {alert.change}
                    </div>
                    <div className="text-xs text-gray-500">{alert.timestamp}</div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </AnimatePresence>

      {alerts.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-8 text-gray-500"
        >
          <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">{t('No active alerts')}</p>
          <p className="text-sm">{t('All sentiment metrics are stable')}</p>
        </motion.div>
      )}
    </motion.div>
  );
};
