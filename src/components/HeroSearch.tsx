import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search } from 'lucide-react';
import slide1 from '../assets/hero-images/slide-1.jpeg';
import slide2 from '../assets/hero-images/slide-2.jpeg';
import slide3 from '../assets/hero-images/slide-3.jpeg';
import { InsightCardData, SearchInsightCard } from './SearchInsightCard';
import { BrandName, BRAND_HERO_DARPAN, BRAND_HERO_JAN, BRAND_TAGLINE } from './BrandMark';
import { useLanguage } from '../i18n/LanguageContext';

const trendingSearches = [
  'BJP Employment Policy',
  'Congress Rally in Delhi',
  'Electricity Prices',
  'Water Supply Issues',
  'Road Infrastructure',
];

const images = [slide1, slide2, slide3];

interface SearchTopic extends InsightCardData {
  keywords: string[];
}

const insightCards: SearchTopic[] = [
  {
    title: 'BJP Employment Policy',
    type: 'party',
    sentiment: { positive: 46, neutral: 30, negative: 24 },
    summary: 'Public discussion around the policy is mostly positive among youth voters, with steady traction in first-time voter segments.',
    regions: ['Delhi', 'Uttar Pradesh', 'Maharashtra'],
    recommendation: 'Focus campaign messaging on job creation benefits and district-level hiring outcomes.',
    sources: ['Twitter', 'News articles', 'Survey reports'],
    keywords: ['bjp employment policy', 'employment policy', 'youth voter sentiment', 'jobs'],
  },
  {
    title: 'Congress Rally in Delhi',
    type: 'party',
    sentiment: { positive: 39, neutral: 34, negative: 27 },
    summary: 'The rally generated moderate positive engagement, especially among undecided urban voters discussing leadership tone.',
    regions: ['Delhi', 'Noida', 'Gurugram'],
    recommendation: 'Amplify high-engagement speech segments and local issue commitments in NCR outreach.',
    sources: ['YouTube', 'TV debates', 'Regional press'],
    keywords: ['congress rally in delhi', 'congress rally', 'delhi rally'],
  },
  {
    title: 'AAP Electricity Subsidy',
    type: 'party',
    sentiment: { positive: 33, neutral: 29, negative: 38 },
    summary: 'Conversation is polarized, with lower-income groups favorable while middle-income voters debate long-term fiscal sustainability.',
    regions: ['Delhi', 'Punjab', 'Haryana'],
    recommendation: 'Pair subsidy messaging with transparent cost and funding details to reduce skepticism.',
    sources: ['Twitter discussions', 'Editorial coverage', 'Public surveys'],
    keywords: ['aap electricity subsidy', 'electricity subsidy', 'electricity price complaints'],
  },
  {
    title: 'BJP Infrastructure Development Plan',
    type: 'party',
    sentiment: { positive: 52, neutral: 26, negative: 22 },
    summary: 'Infrastructure announcements are positively received, particularly around roads and metro expansion narratives.',
    regions: ['Gujarat', 'Maharashtra', 'Karnataka'],
    recommendation: 'Use project completion milestones in campaign storytelling to reinforce governance credibility.',
    sources: ['News portals', 'State bulletins', 'Video commentary'],
    keywords: ['bjp infrastructure development plan', 'infrastructure development', 'road infrastructure'],
  },
  {
    title: 'Congress Farmer Policy',
    type: 'party',
    sentiment: { positive: 36, neutral: 31, negative: 33 },
    summary: 'Rural sentiment is mixed, with strong support in some belts and concerns about implementation timelines in others.',
    regions: ['Punjab', 'Haryana', 'Madhya Pradesh'],
    recommendation: 'Prioritize region-specific farmer communication and emphasize procurement safeguards.',
    sources: ['Farm unions', 'Regional media', 'Field reports'],
    keywords: ['congress farmer policy', 'farmer policy', 'farmer protests'],
  },
  {
    title: 'Unemployment',
    type: 'issue',
    sentiment: { positive: 19, neutral: 29, negative: 52 },
    summary: 'Unemployment remains the most persistent negative conversation driver among youth and working-class groups.',
    regions: ['Delhi', 'Uttar Pradesh', 'Bihar'],
    recommendation: 'Address immediate livelihood concerns and publish district-wise job commitment trackers.',
    sources: ['Twitter discussions', 'News coverage', 'Public surveys'],
    discussionVolume: '8,420 mentions in 24 hours',
    keywords: ['unemployment', 'unemployment sentiment', 'jobs crisis'],
  },
  {
    title: 'Electricity Prices',
    type: 'issue',
    sentiment: { positive: 21, neutral: 33, negative: 46 },
    summary: 'Discussion around electricity costs is rising rapidly, with repeated spikes during monthly billing cycles.',
    regions: ['Delhi', 'Punjab', 'Haryana'],
    recommendation: 'Address price concerns in upcoming policy discussions with a clear household impact narrative.',
    sources: ['Twitter discussions', 'News coverage', 'Public surveys'],
    discussionVolume: '6,710 mentions in 24 hours',
    keywords: ['electricity prices', 'electricity price complaints', 'power tariff'],
  },
  {
    title: 'Transport Infrastructure',
    type: 'issue',
    sentiment: { positive: 28, neutral: 41, negative: 31 },
    summary: 'Transport discourse is high volume and pragmatic, focused on congestion, punctuality, and last-mile access.',
    regions: ['Mumbai', 'Bengaluru', 'Delhi'],
    recommendation: 'Center campaign messaging on practical commute-time improvements and service reliability.',
    sources: ['Commuter forums', 'Local media', 'Civic reports'],
    discussionVolume: '5,140 mentions in 24 hours',
    keywords: ['transport infrastructure', 'transport issues', 'metro delays'],
  },
  {
    title: 'Water Supply Issues',
    type: 'issue',
    sentiment: { positive: 17, neutral: 36, negative: 47 },
    summary: 'Water supply complaints are clustered in peri-urban wards, with residents demanding reliability over seasonal fixes.',
    regions: ['Chennai', 'Hyderabad', 'Delhi'],
    recommendation: 'Commit to ward-level distribution monitoring and communicate outage-response timelines.',
    sources: ['Resident groups', 'News reports', 'Helpline logs'],
    discussionVolume: '4,280 mentions in 24 hours',
    keywords: ['water supply issues', 'water shortage', 'water complaints'],
  },
  {
    title: 'Road Infrastructure',
    type: 'issue',
    sentiment: { positive: 26, neutral: 38, negative: 36 },
    summary: 'Road quality and repair delays are a recurrent concern, especially during monsoon-related disruptions.',
    regions: ['Mumbai', 'Pune', 'Lucknow'],
    recommendation: 'Announce maintenance timelines publicly and track execution status to build trust.',
    sources: ['Citizen reports', 'Municipal updates', 'Regional media'],
    discussionVolume: '3,960 mentions in 24 hours',
    keywords: ['road infrastructure', 'road conditions', 'potholes'],
  },
];

const trendingTopicMap: Record<string, string> = {
  'BJP Employment Policy': 'BJP Employment Policy',
  'Congress Rally in Delhi': 'Congress Rally in Delhi',
  'Electricity Prices': 'Electricity Prices',
  'Water Supply Issues': 'Water Supply Issues',
  'Road Infrastructure': 'Road Infrastructure',
};

export const HeroSearch = () => {
  const { t } = useLanguage();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState('All Topics');
  const [activeCard, setActiveCard] = useState<InsightCardData | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 3500);

    return () => window.clearInterval(timer);
  }, []);

  const getFilteredCards = () => {
    if (searchFilter === 'Political Parties') {
      return insightCards.filter((card) => card.type === 'party');
    }
    if (searchFilter === 'Issues') {
      return insightCards.filter((card) => card.type === 'issue');
    }
    return insightCards;
  };

  const openCardByTitle = (title: string) => {
    const found = insightCards.find((card) => card.title === title);
    if (found) {
      setActiveCard(found);
    }
  };

  const handleSearch = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return;
    }

    const pool = getFilteredCards();
    const match = pool.find((card) => {
      const titleMatch = card.title.toLowerCase().includes(query);
      const keywordMatch = card.keywords.some((keyword) => keyword.includes(query));
      const regionMatch = searchFilter === 'Locations' && card.regions.some((region) => region.toLowerCase().includes(query));
      return titleMatch || keywordMatch || regionMatch;
    });

    if (match) {
      setActiveCard(match);
      return;
    }

    setActiveCard({
      title: `No exact match for "${searchQuery}"`,
      type: 'issue',
      sentiment: { positive: 0, neutral: 0, negative: 0 },
      summary: 'No direct insight card was found for this term. Try broader keywords like unemployment, electricity, transport, or farmer policy topics.',
      regions: ['National'],
      recommendation: 'Use a broader query or choose a trending search to open a curated intelligence briefing.',
      sources: ['Search index'],
      discussionVolume: 'Insufficient direct matches',
    });
  };

  return (
    <section
      className="relative min-h-[520px] overflow-hidden bg-[var(--gov-navy)]"
      style={{
        backgroundImage: `url('${images[currentImageIndex]}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {images.map((image, index) => (
        <div
          key={image}
          className={`absolute inset-0 z-0 bg-cover bg-center transition-opacity duration-[1600ms] ease-in-out ${
            index === currentImageIndex ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundImage: `url('${image}')` }}
          aria-hidden="true"
        />
      ))}
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-[var(--gov-navy)]/70 via-[var(--gov-navy)]/55 to-black/45" />

      <div className="relative z-20 mx-auto max-w-[1400px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-4xl text-center"
        >
          <div
            className={[
              'mx-auto inline-flex flex-col items-center rounded-2xl border border-white/20',
              'bg-white/10 px-6 py-5',
              'backdrop-blur-md sm:px-10 sm:py-6',
            ].join(' ')}
          >
            <p className="mb-2 inline-flex items-center rounded-full border border-white/90 bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white sm:text-xs">
              {t('National Political Intelligence')}
            </p>
            <h1 className="leading-[1.05]">
              <BrandName size="hero" janClassName={BRAND_HERO_JAN} darpanClassName={BRAND_HERO_DARPAN} />
            </h1>
            <p className="mt-3 text-base font-medium text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] sm:text-lg">
              {t(BRAND_TAGLINE)}
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mx-auto mt-8 max-w-5xl rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md sm:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_180px_140px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--gov-muted)]" />
              <input
                type="text"
                placeholder={t('Search constituencies, booths, issues, or political events...')}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    handleSearch();
                  }
                }}
                className="gov-search-input w-full rounded-xl border border-white/50 bg-white px-10 py-3 text-sm text-[var(--gov-text)] outline-none"
              />
            </div>
            <select
              value={searchFilter}
              onChange={(event) => setSearchFilter(event.target.value)}
              className="rounded-xl border border-white/50 bg-white px-3 py-3 text-sm text-[var(--gov-text)] outline-none"
            >
              <option value="All Topics">{t('All Topics')}</option>
              <option value="Political Parties">{t('Political Parties')}</option>
              <option value="Issues">{t('Issues')}</option>
              <option value="Locations">{t('Locations')}</option>
              <option value="Events">{t('Events')}</option>
            </select>
            <button
              onClick={handleSearch}
              className="rounded-xl bg-[var(--gov-saffron)] px-4 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[var(--gov-saffron-strong)] hover:shadow-md"
            >
              {t('Search')}
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm text-white/90">
            <span className="mr-1 font-medium">{t('Trending Searches:')}</span>
            {trendingSearches.map((item) => (
              <button
                key={item}
                onClick={() => {
                  const title = trendingTopicMap[item];
                  if (title) {
                    openCardByTitle(title);
                  }
                }}
                className="rounded-full border border-white/35 bg-white/10 px-3 py-1.5 text-xs transition hover:bg-white/20"
              >
                {t(item)}
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2">
            {images.map((_, index) => (
              <span
                key={`dot-${index}`}
                className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                  index === currentImageIndex ? 'bg-white' : 'bg-white/45'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {activeCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4 py-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.22 }}
              className="max-h-[92vh] w-full max-w-2xl overflow-y-auto"
            >
              <SearchInsightCard
                title={activeCard.title}
                type={activeCard.type}
                sentiment={activeCard.sentiment}
                summary={activeCard.summary}
                regions={activeCard.regions}
                recommendation={activeCard.recommendation}
                sources={activeCard.sources}
                discussionVolume={activeCard.discussionVolume}
                onClose={() => setActiveCard(null)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
