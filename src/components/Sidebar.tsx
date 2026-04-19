import { motion } from 'framer-motion';
import { LayoutDashboard, TrendingUp, Map, Lightbulb, Grid2x2 as Grid, Target, Calendar, Users, AlertTriangle, Database, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'trends', label: 'Sentiment Intelligence', icon: TrendingUp },
  { id: 'heatmap', label: 'Delhi area map', icon: Map },
  { id: 'issues', label: 'Issue Discovery', icon: Lightbulb },
  { id: 'matrix', label: 'Impact Matrix', icon: Grid },
  { id: 'prediction', label: 'Sentiment Prediction', icon: Target },
  { id: 'events', label: 'Event Tracker', icon: Calendar },
  { id: 'personas', label: 'Booth Personas', icon: Users },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
  { id: 'sources', label: 'Data Sources', icon: Database },
];

interface SidebarProps {
  activePage: string;
  onPageChange: (page: string) => void;
}

export const Sidebar = ({ activePage, onPageChange }: SidebarProps) => {
  const { t } = useLanguage();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <motion.aside
      initial={{ x: -100 }}
      animate={{ x: 0, width: collapsed ? '80px' : '280px' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed left-0 top-16 bottom-0 bg-gradient-to-b from-blue-950 to-blue-900 border-r border-orange-600/30 shadow-xl z-40 overflow-hidden"
    >
      <div className="h-full flex flex-col">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-6 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-lg z-10 hover:bg-orange-600 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </motion.button>

        <div className="flex-1 py-6 overflow-y-auto scrollbar-thin scrollbar-thumb-blue-800 scrollbar-track-transparent">
          <nav className="space-y-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;

              return (
                <motion.button
                  key={item.id}
                  whileHover={{ x: 5 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onPageChange(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all group relative overflow-hidden ${
                    isActive
                      ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg'
                      : 'text-gray-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                  <Icon className={`w-5 h-5 flex-shrink-0 relative z-10 ${isActive ? 'animate-pulse' : ''}`} />
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="font-medium text-sm relative z-10 whitespace-nowrap"
                    >
                      {t(item.label)}
                    </motion.span>
                  )}
                  {isActive && !collapsed && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="ml-auto w-2 h-2 bg-white rounded-full relative z-10"
                    />
                  )}
                </motion.button>
              );
            })}
          </nav>
        </div>

        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-4 border-t border-blue-800/50"
          >
            <div className="bg-blue-900/50 rounded-lg p-3 border border-orange-500/30">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs text-gray-300 font-medium">{t('Live Data Feed')}</span>
              </div>
              <p className="text-xs text-gray-400">
                {t('Real-time updates active')}
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </motion.aside>
  );
};
