import { AlertTriangle, Landmark, MapPin, MessageCircle, Newspaper, Radio } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface Metric {
  label: string;
  value: string;
  icon: React.ElementType;
}

const stats: Metric[] = [
  { icon: MessageCircle, value: '428,600', label: 'Total Social Posts Analyzed' },
  { icon: Newspaper, value: '18,450', label: 'Political News Articles Monitored' },
  { icon: AlertTriangle, value: '129', label: 'Active Issues Detected' },
  { icon: Landmark, value: '543', label: 'Constituencies Tracked' },
  { icon: MapPin, value: '2,715', label: 'Booths Monitored' },
  { icon: Radio, value: '37', label: 'Live Alerts' },
];

export const MetricsPanel = () => {
  const { t } = useLanguage();
  return (
    <section className="relative z-20 mx-auto -mt-10 w-full max-w-[1400px] px-4 pb-12 sm:-mt-12 sm:px-6 lg:-mt-16 lg:px-8">
      <div className="rounded-xl bg-white px-5 py-6 shadow-lg sm:px-8 lg:px-10">
        <div className="grid grid-cols-2 gap-y-6 md:grid-cols-3 lg:grid-cols-6 lg:gap-y-0">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <article
                key={stat.label}
                className="flex flex-col items-center px-4 text-center lg:border-r lg:border-gray-200 lg:last:border-r-0 lg:px-6"
              >
                <Icon className="mb-2 h-5 w-5 text-orange-500" />
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                <p className="mt-1 text-sm text-gray-500">{t(stat.label)}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
