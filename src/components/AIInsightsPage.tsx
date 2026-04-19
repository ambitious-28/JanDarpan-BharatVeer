import { motion } from 'framer-motion';
import { ChatbotSection } from './ChatbotSection';
import { useLanguage } from '../i18n/LanguageContext';

type IssueCategory =
  | 'Water Supply'
  | 'Electricity'
  | 'Unemployment'
  | 'Road Infrastructure'
  | 'Public Transport'
  | 'Healthcare'
  | 'Education'
  | 'Women Safety'
  | 'Garbage Collection'
  | 'Other';

export interface IssueCard {
  id: string;
  title: string;
  issueCategory: IssueCategory;
  severity: 'critical' | 'warning' | 'medium';
  reportCount: number;
  insight: string;
  recommendation: string;
  affectedAreas: string[];
}

export const AIInsightsPage = () => {
  const { t } = useLanguage();
  return (
    <section className="flex h-full w-full flex-col bg-gradient-to-br from-emerald-50 via-white to-blue-50">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative flex flex-1 flex-col"
        >
          <div className="pointer-events-none absolute inset-x-14 -top-6 h-20 rounded-full bg-emerald-200/35 blur-3xl" />
          <ChatbotSection />
        </motion.div>
      </div>
    </section>
  );
};
