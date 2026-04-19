import { motion } from 'framer-motion';
import { Search, Bell, User } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo, BrandName, BRAND_TAGLINE } from './BrandMark';
import { useLanguage } from '../i18n/LanguageContext';

export const TopNav = () => {
  const { t } = useLanguage();
  const [notifications] = useState(3);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-0 left-0 right-0 h-16 bg-gradient-to-r from-blue-950 to-blue-900 border-b border-orange-600/30 shadow-lg z-50"
    >
      <div className="h-full px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-lg ring-1 ring-white/15">
              <BrandLogo className="h-full w-full" />
            </div>
            <div>
              <h1 className="leading-tight">
                <BrandName size="md" />
              </h1>
              <p className="text-xs text-white/80">{BRAND_TAGLINE}</p>
            </div>
          </motion.div>
        </div>

        <div className="flex-1 max-w-2xl mx-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder={t('Search constituencies, booths, issues...')}
              className="w-full pl-10 pr-4 py-2 bg-blue-900/50 border border-blue-700/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="relative p-2 text-gray-300 hover:text-white transition-colors"
          >
            <Bell className="w-6 h-6" />
            {notifications > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center text-white font-bold animate-pulse"
              >
                {notifications}
              </motion.span>
            )}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center text-white shadow-lg"
          >
            <User className="w-5 h-5" />
          </motion.button>
        </div>
      </div>
    </motion.nav>
  );
};
