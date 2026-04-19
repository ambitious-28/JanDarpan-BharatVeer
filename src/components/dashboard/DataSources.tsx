import { motion } from 'framer-motion';
import { Database, Twitter, MessageSquare, Youtube, Users, FileText, BarChart3 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DataSource {
  category: string;
  sources: {
    name: string;
    icon: React.ElementType;
    count: number;
    status: 'active' | 'limited' | 'inactive';
  }[];
}

const dataSources: DataSource[] = [
  {
    category: 'Social Media',
    sources: [
      { name: 'Twitter / X', icon: Twitter, count: 45230, status: 'active' },
      { name: 'Reddit', icon: MessageSquare, count: 12450, status: 'active' },
      { name: 'YouTube', icon: Youtube, count: 8920, status: 'active' },
      { name: 'Facebook', icon: Users, count: 34120, status: 'limited' },
    ],
  },
  {
    category: 'News Sources',
    sources: [
      { name: 'News Articles', icon: FileText, count: 5640, status: 'active' },
      { name: 'Political Commentary', icon: BarChart3, count: 3280, status: 'active' },
    ],
  },
  {
    category: 'Surveys & Reports',
    sources: [
      { name: 'Opinion Polls', icon: BarChart3, count: 890, status: 'active' },
      { name: 'Field Reports', icon: FileText, count: 1240, status: 'active' },
    ],
  },
];

export const DataSources = () => {
  const { t } = useLanguage();
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return { bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' };
      case 'limited':
        return { bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500' };
      default:
        return { bg: 'bg-gray-100', text: 'text-gray-700', dot: 'bg-gray-500' };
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
          <Database className="w-6 h-6 text-orange-500" />
          {t('Data Sources')}
        </h3>
        <div className="text-sm text-gray-600">
          {t('Total')}: <span className="font-bold text-gray-800">111,770</span> {t('data points')}
        </div>
      </div>

      <div className="space-y-6">
        {dataSources.map((category, catIndex) => (
          <motion.div
            key={category.category}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: catIndex * 0.1 }}
          >
            <h4 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">
              {t(category.category)}
            </h4>
            <div className="grid grid-cols-2 gap-3">
              {category.sources.map((source, srcIndex) => {
                const Icon = source.icon;
                const statusColors = getStatusColor(source.status);

                return (
                  <motion.div
                    key={source.name}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: catIndex * 0.1 + srcIndex * 0.05 }}
                    whileHover={{ scale: 1.03, y: -2 }}
                    className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border-2 border-blue-200 hover:border-orange-300 transition-all cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="p-2 bg-white rounded-lg shadow-sm">
                        <Icon className="w-5 h-5 text-blue-600" />
                      </div>
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 2, repeat: Infinity, delay: srcIndex * 0.3 }}
                        className={`w-2 h-2 ${statusColors.dot} rounded-full`}
                      />
                    </div>

                    <div className="mb-2">
                      <div className="font-semibold text-gray-800 text-sm mb-1">{t(source.name)}</div>
                      <div className="text-2xl font-bold text-blue-600">
                        {source.count.toLocaleString()}
                      </div>
                    </div>

                    <div className={`inline-block px-2 py-1 rounded text-xs font-medium ${statusColors.bg} ${statusColors.text}`}>
                      {t(source.status.toUpperCase())}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-6 bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-4 border-2 border-orange-200"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-gray-700 mb-1">{t('Real-Time Data Feed')}</div>
            <div className="text-xs text-gray-600">{t('Last updated')}: {t('Just now')}</div>
          </div>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full"
          />
        </div>
      </motion.div>
    </motion.div>
  );
};
