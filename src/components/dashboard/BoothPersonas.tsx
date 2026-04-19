import { motion } from 'framer-motion';
import { Users, Briefcase, TrendingUp, MessageCircle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Persona {
  boothId: number;
  population: string;
  ageGroup: string;
  keyIssues: string[];
  sentimentDrivers: string[];
  messaging: string[];
}

const personas: Persona[] = [
  {
    boothId: 47,
    population: 'Working class voters',
    ageGroup: '25-40 years',
    keyIssues: ['Unemployment', 'Transport'],
    sentimentDrivers: ['Economic stability', 'Infrastructure'],
    messaging: ['Job creation programs', 'Transport improvement'],
  },
  {
    boothId: 89,
    population: 'Middle class families',
    ageGroup: '35-50 years',
    keyIssues: ['Education', 'Healthcare'],
    sentimentDrivers: ['Quality of life', 'Safety'],
    messaging: ['Better schools', 'Healthcare access'],
  },
  {
    boothId: 112,
    population: 'Young professionals',
    ageGroup: '22-35 years',
    keyIssues: ['Housing', 'Technology'],
    sentimentDrivers: ['Growth opportunities', 'Innovation'],
    messaging: ['Affordable housing', 'Digital infrastructure'],
  },
];

export const BoothPersonas = () => {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-xl border-2 border-blue-100 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Users className="w-6 h-6 text-orange-500" />
          {t('AI Booth Persona Profiles')}
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {personas.map((persona, index) => (
          <motion.div
            key={persona.boothId}
            initial={{ opacity: 0, rotateY: 90 }}
            animate={{ opacity: 1, rotateY: 0 }}
            transition={{ delay: index * 0.2 }}
            whileHover={{ y: -8, rotateY: 5 }}
            className="relative bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 border-2 border-blue-200 shadow-lg hover:shadow-2xl transition-all"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className="absolute top-4 right-4 bg-orange-500 text-white px-3 py-1 rounded-full text-sm font-bold">
              {t('Booth')} {persona.boothId}
            </div>

            <div className="mt-8 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-2">
                  <Users className="w-4 h-4" />
                  {t('Population Profile')}
                </div>
                <div className="text-gray-800 font-medium">{t(persona.population)}</div>
                <div className="text-sm text-gray-600">{t(persona.ageGroup)}</div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-2">
                  <Briefcase className="w-4 h-4" />
                  {t('Key Issues')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {persona.keyIssues.map((issue) => (
                    <span
                      key={issue}
                      className="bg-red-100 text-red-700 px-2 py-1 rounded-md text-xs font-medium"
                    >
                      {t(issue)}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-2">
                  <TrendingUp className="w-4 h-4" />
                  {t('Sentiment Drivers')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {persona.sentimentDrivers.map((driver) => (
                    <span
                      key={driver}
                      className="bg-green-100 text-green-700 px-2 py-1 rounded-md text-xs font-medium"
                    >
                      {t(driver)}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-2">
                  <MessageCircle className="w-4 h-4" />
                  {t('Suggested Messaging')}
                </div>
                <ul className="space-y-1">
                  {persona.messaging.map((msg) => (
                    <li key={msg} className="text-sm text-gray-700 flex items-start gap-2">
                      <span className="text-orange-500 mt-1">•</span>
                      <span>{t(msg)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <motion.div
              className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 to-orange-600"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: index * 0.2 + 0.5, duration: 0.8 }}
              style={{ transformOrigin: 'left' }}
            />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
