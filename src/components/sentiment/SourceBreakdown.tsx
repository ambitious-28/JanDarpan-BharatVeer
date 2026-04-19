import { Newspaper, Youtube, Twitter, Instagram } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface SourceBreakdownProps {
  sources: {
    news: number;
    youtube: number;
    twitter: number;
    instagram: number;
    total?: number;
  };
}

export const SourceBreakdown = ({ sources }: SourceBreakdownProps) => {
  const { t } = useLanguage();
  const total = sources.total || sources.news + sources.youtube + sources.twitter + sources.instagram;

  const sourceConfig = [
    {
      key: 'news',
      label: 'News',
      icon: Newspaper,
      count: sources.news,
      color: 'text-blue-600',
      bg: 'bg-blue-50 border-blue-200 hover:bg-blue-100',
    },
    {
      key: 'youtube',
      label: 'YouTube',
      icon: Youtube,
      count: sources.youtube,
      color: 'text-red-600',
      bg: 'bg-red-50 border-red-200 hover:bg-red-100',
    },
    {
      key: 'twitter',
      label: 'Twitter',
      icon: Twitter,
      count: sources.twitter,
      color: 'text-sky-500',
      bg: 'bg-sky-50 border-sky-200 hover:bg-sky-100',
    },
    {
      key: 'instagram',
      label: 'Instagram',
      icon: Instagram,
      count: sources.instagram,
      color: 'text-pink-600',
      bg: 'bg-pink-50 border-pink-200 hover:bg-pink-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {sourceConfig.map((source) => {
        const Icon = source.icon;
        const percentage = total > 0 ? ((source.count / total) * 100).toFixed(0) : 0;

        return (
          <div
            key={source.key}
            className={`rounded-xl border p-3 transition-colors ${source.bg}`}
          >
            <div className="flex items-center gap-2">
              <Icon className={`h-5 w-5 ${source.color}`} />
              <span className="text-sm font-medium text-gray-700">{t(source.label)}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-2xl font-bold text-gray-800">{source.count}</span>
              <span className="text-xs text-gray-500">({percentage}%)</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default SourceBreakdown;
