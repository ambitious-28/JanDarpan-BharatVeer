import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BoothData, getSentimentScore, getSentimentScoreAsync } from '../../data/sentimentHelpers';
import { Constituency, DELHI_CONSTITUENCIES, ZONE_MAP, ZoneName } from '../../data/delhiConstituencies';
import { ConstituencyCard } from '../../components/ConstituencyCard';
import { ConstituencyDetail, DashboardTab } from '../../components/ConstituencyDetail';
import { Vote, Users, MapPin, Crown, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import bjpLogo from '../../assets/party-logos/bjp.png';
import aapLogo from '../../assets/party-logos/aap.png';
import cmImage from '../../assets/cm-image.jpg';
import './ConstituencyDashboard.css';
import { useLanguage } from '../../i18n/LanguageContext';

const ZONE_ORDER: ZoneName[] = ['North Delhi', 'South Delhi', 'East Delhi', 'West Delhi', 'Central Delhi'];

export const ConstituencyDashboardPage = () => {
  const { t } = useLanguage();
  const [selectedConstituency, setSelectedConstituency] = useState<Constituency | null>(null);
  const [selectedTab, setSelectedTab] = useState<DashboardTab>('issues');
  const [activeZone, setActiveZone] = useState<ZoneName>('North Delhi');
  const [updatedMinutes, setUpdatedMinutes] = useState(3);
  const [sentimentScores, setSentimentScores] = useState<Record<number, number>>({});
  const [loadingSentiment, setLoadingSentiment] = useState(true);

  // Fetch real sentiment scores from API on mount
  useEffect(() => {
    const fetchSentimentScores = async () => {
      setLoadingSentiment(true);
      const scores: Record<number, number> = {};

      // Fetch sentiment for all constituencies
      await Promise.all(
        DELHI_CONSTITUENCIES.map(async (constituency) => {
          try {
            const score = await getSentimentScoreAsync(constituency);
            scores[constituency.id] = score;
          } catch (error) {
            console.error(`Failed to fetch sentiment for ${constituency.name}:`, error);
            // Fallback to mock data
            scores[constituency.id] = getSentimentScore(constituency);
          }
        })
      );

      setSentimentScores(scores);
      setLoadingSentiment(false);
    };

    fetchSentimentScores();

    // Refresh sentiment scores every 5 minutes
    const sentimentRefreshInterval = setInterval(fetchSentimentScores, 5 * 60 * 1000);

    return () => clearInterval(sentimentRefreshInterval);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setUpdatedMinutes((prev) => (prev >= 59 ? 1 : prev + 1));
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    if (selectedConstituency) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [selectedConstituency]);

  useEffect(() => {
    if (!selectedConstituency) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedConstituency(null);
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [selectedConstituency]);

  const visibleConstituencies = useMemo(() => {
    const selectedNames = ZONE_MAP[activeZone];
    const byName = new Map(DELHI_CONSTITUENCIES.map((item) => [item.name, item]));

    return selectedNames
      .map((name) => byName.get(name))
      .filter((item): item is Constituency => Boolean(item));
  }, [activeZone]);

  // Compute aggregate stats from real scores
  const aggregateStats = useMemo(() => {
    const scores = Object.values(sentimentScores);
    if (scores.length === 0) return { avg: 0, positive: 0, atRisk: 0 };
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const positive = scores.filter((s) => s >= 65).length;
    const atRisk = scores.filter((s) => s < 45).length;
    return { avg, positive, atRisk };
  }, [sentimentScores]);

  const handleSelectConstituency = (constituency: Constituency) => {
    setSelectedConstituency(constituency);
    setSelectedTab('issues');
  };

  const handleBackToList = () => {
    setSelectedConstituency(null);
  };

  const handleZoneChange = (zone: ZoneName) => {
    setActiveZone(zone);
    setSelectedConstituency(null);
  };

  const statsTiles = [
    {
      label: t('BJP Seats'),
      value: '48',
      icon: Vote,
      accent: '#FF9933',
      bgGradient: 'from-orange-50 to-orange-100/50',
      borderColor: 'border-orange-200/60',
      logo: bjpLogo,
      glowColor: 'rgba(255, 153, 51, 0.25)',
    },
    {
      label: t('AAP Seats'),
      value: '22',
      icon: Users,
      accent: '#0066CC',
      bgGradient: 'from-blue-50 to-blue-100/50',
      borderColor: 'border-blue-200/60',
      logo: aapLogo,
      glowColor: 'rgba(0, 102, 204, 0.25)',
    },
    {
      label: t('Total Constituencies'),
      value: '70',
      icon: MapPin,
      accent: '#0f172a',
      bgGradient: 'from-slate-50 to-slate-100/50',
      borderColor: 'border-slate-200/60',
      glowColor: 'rgba(15, 23, 42, 0.15)',
    },
    {
      label: t('CM'),
      value: t("Hon'ble Rekha Gupta"),
      subtitle: t('BJP'),
      icon: Crown,
      accent: '#7c3aed',
      bgGradient: 'from-violet-50 to-violet-100/50',
      borderColor: 'border-violet-200/60',
      cmPhoto: cmImage,
      glowColor: 'rgba(124, 58, 237, 0.2)',
    },
  ];

  return (
    <div
      className="relative min-h-screen overflow-hidden"
      style={{
        background: `
          radial-gradient(circle at 20% 40%, #fb923c 0%, transparent 40%),
          radial-gradient(circle at 50% 60%, #86efac 0%, transparent 45%),
          radial-gradient(circle at 80% 40%, #67e8f9 0%, transparent 40%),
          #f8fafc
        `,
        backdropFilter: 'blur(80px)',
      }}
    >
    <section className="relative w-full px-4 py-4 sm:px-6 lg:px-8">
      {/* ── Stats Grid ── */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsTiles.map((tile, idx) => {
          const Icon = tile.icon;
          return (
            <motion.div
              key={tile.label}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: idx * 0.1, ease: [0.25, 0.1, 0.25, 1] }}
              whileHover={{ y: -4, scale: 1.02 }}
              className={`group relative overflow-hidden rounded-2xl border bg-white/70 backdrop-blur-xl ${tile.borderColor} p-5 cursor-pointer`}
              style={{
                boxShadow: `0 4px 24px -4px ${tile.glowColor}, 0 1px 3px rgba(0,0,0,0.06)`,
              }}
            >
              {/* Accent glow */}
              <div
                className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-20 blur-2xl transition-opacity duration-500 group-hover:opacity-40"
                style={{ backgroundColor: tile.accent }}
              />

              <div className="relative flex items-center gap-3">
                {/* Left: Party logo or icon */}
                {'logo' in tile && tile.logo ? (
                  <motion.div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/60 bg-white/80 shadow-sm"
                    whileHover={{ rotate: [0, -5, 5, 0] }}
                    transition={{ duration: 0.5 }}
                  >
                    <img src={tile.logo} alt={tile.label} className="h-8 w-8 object-contain" />
                  </motion.div>
                ) : 'cmPhoto' in tile && tile.cmPhoto ? (
                  <motion.div
                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 shadow-sm"
                    style={{ borderColor: tile.accent }}
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <img src={tile.cmPhoto} alt={tile.value} className="h-full w-full object-cover" />
                  </motion.div>
                ) : (
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110"
                    style={{ backgroundColor: `${tile.accent}14` }}
                  >
                    <Icon className="h-6 w-6" style={{ color: tile.accent }} strokeWidth={1.8} />
                  </div>
                )}

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {tile.label}
                  </p>
                  <p className="mt-0.5 truncate text-xl font-bold leading-tight" style={{ color: tile.accent }}>
                    {tile.value}
                  </p>
                  {'subtitle' in tile && tile.subtitle && (
                    <p className="mt-0.5 text-[11px] font-semibold text-slate-500">{tile.subtitle}</p>
                  )}
                </div>

                {/* Right: Icon badge */}
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-300 group-hover:scale-110 group-hover:shadow-md"
                  style={{ backgroundColor: `${tile.accent}12` }}
                >
                  <Icon className="h-4 w-4" style={{ color: tile.accent }} strokeWidth={2} />
                </div>
              </div>

              {/* Bottom accent bar */}
              <motion.div
                className="absolute bottom-0 left-0 h-[2px] rounded-full"
                style={{ backgroundColor: tile.accent }}
                initial={{ width: '0%' }}
                whileInView={{ width: '100%' }}
                transition={{ duration: 0.8, delay: idx * 0.1 + 0.3, ease: 'easeOut' }}
              />
            </motion.div>
          );
        })}
      </div>

      {/* ── Zone Tabs ── */}
      <div className="zone-tabs mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 backdrop-blur-sm">
        {ZONE_ORDER.map((zone) => (
          <button
            key={zone}
            type="button"
            className={`zone-tab ${activeZone === zone ? 'active' : ''}`}
            onClick={() => handleZoneChange(zone)}
          >
            {t(zone)}
            <span className="zone-count">{ZONE_MAP[zone].length}</span>
          </button>
        ))}
      </div>

      {/* ── Constituency Grid ── */}
      <div className="constituency-grid">
        {loadingSentiment ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-600" />
            <p className="mt-3 text-sm text-slate-500">{t('Loading sentiment data...')}</p>
          </div>
        ) : (
          visibleConstituencies.map((constituency) => (
            <ConstituencyCard
              key={constituency.id}
              constituency={constituency}
              sentimentScore={sentimentScores[constituency.id] ?? getSentimentScore(constituency)}
              onSelect={handleSelectConstituency}
              isSelected={selectedConstituency?.id === constituency.id}
            />
          ))
        )}
      </div>

      {/* ── Detail Modal ── */}
      {selectedConstituency && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-6 sm:p-8 sm:pt-10">
          <button
            type="button"
            aria-label={t('Close constituency details')}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={handleBackToList}
          />
          <div className="relative max-h-[calc(100vh-4rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/60 bg-[#f8fafc]/95 p-1 shadow-[0_30px_80px_rgba(15,23,42,0.35)]">
            <ConstituencyDetail
              constituency={selectedConstituency}
              selectedTab={selectedTab}
              onSelectTab={setSelectedTab}
              onBack={handleBackToList}
            />
          </div>
        </div>
      )}
    </section>
    </div>
  );
};
