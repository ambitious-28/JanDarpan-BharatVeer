import { Activity, BrainCircuit, Newspaper, SearchCheck } from 'lucide-react';
import { BrandLogo, BrandName, BRAND_TAGLINE } from './BrandMark';
import { useLanguage } from '../i18n/LanguageContext';

const featureKeys = [
  { icon: Activity, label: 'Real-time sentiment monitoring' },
  { icon: Newspaper, label: 'Political news intelligence' },
  { icon: SearchCheck, label: 'Issue tracking and trend detection' },
  { icon: BrainCircuit, label: 'AI-driven campaign insights' },
];

export const ClosingSection = () => {
  const { t } = useLanguage();
  return (
    <section className="bg-gradient-to-b from-[#142a66] to-[#0a1a4f] py-12 text-white">
      <div className="mx-auto max-w-5xl px-6 text-center">
        <div className="mb-3 inline-flex h-14 w-14 items-center justify-center overflow-hidden rounded-full shadow-lg ring-1 ring-white/20">
          <BrandLogo className="h-full w-full" />
        </div>

        <h2 className="text-3xl font-bold tracking-wide">{t('Built by Team BharatVeer')}</h2>

        <div className="mx-auto mt-3 h-[3px] w-20 rounded-full bg-[#f97316]" />

        <h3 className="mt-4">
          <BrandName size="lg" />
        </h3>

        <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-blue-100 sm:text-base">
          {t(BRAND_TAGLINE)}. {t('A next-generation platform to monitor public sentiment, political events, and issue trends across India using AI-driven intelligence.')}
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featureKeys.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.label}
                className="rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-md transition duration-300 hover:scale-105"
              >
                <Icon className="mx-auto h-5 w-5 text-blue-200" />
                <p className="mt-2 text-sm text-blue-50">{t(feature.label)}</p>
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-xs text-blue-200 sm:text-sm">{t('© 2026 BharatVeer Research Initiative')}</p>
      </div>
    </section>
  );
};
