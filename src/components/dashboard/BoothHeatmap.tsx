import { motion } from 'framer-motion';
import { Map, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Booth {
  id: number;
  name: string;
  lat: number;
  lng: number;
  sentiment: number;
  topIssue: string;
  voters: number;
}

const booths: Booth[] = [
  { id: 1, name: 'Booth 47 - Connaught Place', lat: 28.6304, lng: 77.2177, sentiment: 72, topIssue: 'Jobs', voters: 2340 },
  { id: 2, name: 'Booth 89 - Karol Bagh', lat: 28.6519, lng: 77.1900, sentiment: 45, topIssue: 'Transport', voters: 3120 },
  { id: 3, name: 'Booth 112 - Rohini', lat: 28.7495, lng: 77.0736, sentiment: 68, topIssue: 'Infrastructure', voters: 2890 },
  { id: 4, name: 'Booth 204 - Dwarka', lat: 28.5921, lng: 77.0460, sentiment: 34, topIssue: 'Electricity', voters: 3450 },
  { id: 5, name: 'Booth 156 - Vasant Kunj', lat: 28.5244, lng: 77.1588, sentiment: 78, topIssue: 'Healthcare', voters: 2650 },
  { id: 6, name: 'Booth 78 - Janakpuri', lat: 28.6219, lng: 77.0854, sentiment: 52, topIssue: 'Roads', voters: 2980 },
];

export const BoothHeatmap = () => {
  const { t } = useLanguage();
  const [selectedBooth, setSelectedBooth] = useState<Booth | null>(null);

  const getSentimentColor = (sentiment: number) => {
    if (sentiment >= 60) return { bg: 'bg-green-500', text: 'text-green-600', border: 'border-green-400' };
    if (sentiment >= 40) return { bg: 'bg-yellow-500', text: 'text-yellow-600', border: 'border-yellow-400' };
    return { bg: 'bg-red-500', text: 'text-red-600', border: 'border-red-400' };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Map className="w-6 h-6 text-orange-500" />
          {t('Polling booths — public mood at a glance')}
        </h3>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full" />
            <span className="text-gray-600">{t('Positive')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full" />
            <span className="text-gray-600">{t('Neutral')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full" />
            <span className="text-gray-600">{t('Negative')}</span>
          </div>
        </div>
      </div>

      <div className="relative bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-8 min-h-[400px] border-2 border-blue-200">
        <div className="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMCIgb3BhY2l0eT0iMC4xIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')]" />

        <div className="relative grid grid-cols-3 gap-4">
          {booths.map((booth, index) => {
            const colors = getSentimentColor(booth.sentiment);
            return (
              <motion.div
                key={booth.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.05, zIndex: 10 }}
                onClick={() => setSelectedBooth(booth)}
                className={`relative cursor-pointer bg-white rounded-lg p-4 border-2 ${colors.border} shadow-lg hover:shadow-xl transition-all`}
              >
                <div className="flex items-start justify-between mb-2">
                  <MapPin className={`w-5 h-5 ${colors.text}`} />
                  <motion.div
                    className={`w-3 h-3 ${colors.bg} rounded-full`}
                    animate={{ scale: [1, 1.3, 1] }}
                    transition={{ duration: 2, repeat: Infinity, delay: index * 0.2 }}
                  />
                </div>
                <div className="text-sm font-semibold text-gray-800 mb-1 line-clamp-2">
                  {booth.name}
                </div>
                <div className={`text-2xl font-bold ${colors.text} mb-2`}>
                  {booth.sentiment}%
                </div>
                <div className="text-xs text-gray-600">
                  {t('Top')}: {t(booth.topIssue)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {booth.voters.toLocaleString()} {t('voters')}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {selectedBooth && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-6 border-2 border-orange-200"
        >
          <div className="flex items-start justify-between mb-4">
            <div>
              <h4 className="text-lg font-bold text-gray-800">{selectedBooth.name}</h4>
              <p className="text-sm text-gray-600">{t('Booth ID')}: {selectedBooth.id}</p>
            </div>
            <button
              onClick={() => setSelectedBooth(null)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-3">
              <div className="text-xs text-gray-600 mb-1">{t('Sentiment Score')}</div>
              <div className={`text-2xl font-bold ${getSentimentColor(selectedBooth.sentiment).text}`}>
                {selectedBooth.sentiment}%
              </div>
            </div>
            <div className="bg-white rounded-lg p-3">
              <div className="text-xs text-gray-600 mb-1">{t('Top Issue')}</div>
              <div className="text-lg font-semibold text-gray-800">{t(selectedBooth.topIssue)}</div>
            </div>
            <div className="bg-white rounded-lg p-3">
              <div className="text-xs text-gray-600 mb-1">{t('Total Voters')}</div>
              <div className="text-2xl font-bold text-blue-600">{selectedBooth.voters.toLocaleString()}</div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};
