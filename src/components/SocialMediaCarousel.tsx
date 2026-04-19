import { useEffect, useRef } from 'react';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Facebook,
  Heart,
  Instagram,
  MessageCircle,
  Play,
  Repeat2,
  ThumbsUp,
  Twitter,
  Youtube,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

type Platform = 'instagram' | 'twitter' | 'youtube' | 'facebook' | 'reddit';

interface SocialPost {
  id: string;
  platform: Platform;
  username: string;
  name: string;
  image: string;
  text: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  issue: string;
  likes?: string;
  comments?: string;
  replies?: string;
  retweets?: string;
  views?: string;
  upvotes?: string;
}

const socialPosts: SocialPost[] = [
  {
    id: 'ig-1',
    platform: 'instagram',
    username: '@citizen_voice',
    name: 'Citizen Voice',
    image: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=900&q=80',
    text: 'Electricity bills are getting too high this month. Families need stable pricing support.',
    likes: '2.1K',
    comments: '420',
    sentiment: 'Negative',
    issue: 'Electricity',
  },
  {
    id: 'x-1',
    platform: 'twitter',
    username: '@DelhiCitizen',
    name: 'Delhi Citizen',
    image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80',
    text: 'Electricity prices in Delhi are getting out of control this quarter.',
    likes: '1.2K',
    replies: '320',
    retweets: '420',
    sentiment: 'Negative',
    issue: 'Electricity',
  },
  {
    id: 'yt-1',
    platform: 'youtube',
    username: '@PublicPulseIndia',
    name: 'Public Pulse India',
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=900&q=80',
    text: 'Public transport delays affecting commuters across metro routes',
    views: '85K views',
    comments: '1.1K',
    sentiment: 'Neutral',
    issue: 'Transport',
  },
  {
    id: 'fb-1',
    platform: 'facebook',
    username: 'Delhi Local Watch',
    name: 'Delhi Local Watch',
    image: 'https://images.unsplash.com/photo-1593113598332-cd59a93f7f70?auto=format&fit=crop&w=900&q=80',
    text: 'Residents are asking for clearer timelines on water supply restoration in outer wards.',
    likes: '980',
    comments: '188',
    sentiment: 'Negative',
    issue: 'Water Supply',
  },
  {
    id: 'rd-1',
    platform: 'reddit',
    username: 'r/IndiaPublicOpinion',
    name: 'r/IndiaPublicOpinion',
    image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80',
    text: 'Unemployment discussion thread: what local policy action should be prioritized first?',
    upvotes: '3.4K',
    comments: '640',
    sentiment: 'Neutral',
    issue: 'Unemployment',
  },
];

const sentimentTone = {
  Positive: 'bg-green-100 text-green-700',
  Neutral: 'bg-yellow-100 text-yellow-700',
  Negative: 'bg-red-100 text-red-700',
};

const issueTone = 'rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700';

const imageFallback = 'https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=900&q=80';

export const SocialMediaCarousel = () => {
  const { t } = useLanguage();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollByCards = (direction: 'left' | 'right') => {
    if (!scrollRef.current) {
      return;
    }

    const amount = direction === 'left' ? -350 : 350;
    scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
  };

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) {
      return;
    }

    const timer = window.setInterval(() => {
      const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 8;
      if (atEnd) {
        node.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }
      node.scrollBy({ left: 350, behavior: 'smooth' });
    }, 4200);

    return () => window.clearInterval(timer);
  }, []);

  const renderBadgeRow = (post: SocialPost) => (
    <div className="mt-3 flex gap-2 text-xs">
      <span className={`rounded-full px-2.5 py-1 font-semibold ${sentimentTone[post.sentiment]}`}>
        {t('Sentiment')}: {t(post.sentiment)}
      </span>
      <span className={issueTone}>{t('Issue')}: {t(post.issue)}</span>
    </div>
  );

  const renderPlatformCard = (post: SocialPost) => {
    if (post.platform === 'instagram') {
      return (
        <div className="h-full rounded-xl bg-white p-4 shadow-md transition hover:shadow-lg">
          <div className="mb-3 flex items-center gap-2">
            <Instagram className="h-5 w-5 text-pink-500" />
            <div>
              <p className="text-sm font-semibold text-[var(--gov-text)]">{post.username}</p>
              <p className="text-xs text-[var(--gov-muted)]">{t('Instagram')}</p>
            </div>
          </div>
          <img
            src={post.image}
            alt="Instagram post"
            className="mb-3 h-40 w-full rounded-lg object-cover"
            onError={(event) => {
              event.currentTarget.src = imageFallback;
            }}
          />
          <p className="text-sm leading-relaxed text-[var(--gov-text)]">{post.text}</p>
          <div className="mt-3 flex items-center gap-4 text-xs text-[var(--gov-muted)]">
            <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" />{post.likes} {t('likes')}</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{post.comments} {t('comments')}</span>
          </div>
          {renderBadgeRow(post)}
        </div>
      );
    }

    if (post.platform === 'twitter') {
      return (
        <div className="h-full rounded-xl bg-white p-4 shadow-md transition hover:shadow-lg">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">DC</div>
            <div>
              <p className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--gov-text)]">
                {post.name}
                <BadgeCheck className="h-3.5 w-3.5 text-sky-500" />
              </p>
              <p className="text-xs text-[var(--gov-muted)]">{post.username} · X</p>
            </div>
            <Twitter className="ml-auto h-4 w-4 text-sky-500" />
          </div>
          <img
            src={post.image}
            alt="Twitter post"
            className="mb-3 h-40 w-full rounded-lg object-cover"
            onError={(event) => {
              event.currentTarget.src = imageFallback;
            }}
          />
          <p className="text-sm leading-relaxed text-[var(--gov-text)]">{post.text}</p>
          <div className="mt-3 flex items-center gap-4 text-xs text-[var(--gov-muted)]">
            <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" />{post.likes}</span>
            <span className="inline-flex items-center gap-1"><Repeat2 className="h-3.5 w-3.5" />{post.retweets}</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{post.replies}</span>
          </div>
          {renderBadgeRow(post)}
        </div>
      );
    }

    if (post.platform === 'youtube') {
      return (
        <div className="h-full rounded-xl bg-white p-4 shadow-md transition hover:shadow-lg">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
            <Youtube className="h-4 w-4" />
            {t('YouTube')}
          </div>
          <div className="relative">
            <img
              src={post.image}
              alt="YouTube thumbnail"
              className="mb-3 h-40 w-full rounded-lg object-cover"
              onError={(event) => {
                event.currentTarget.src = imageFallback;
              }}
            />
            <Play className="pointer-events-none absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-white/95" />
          </div>
          <p className="text-sm font-semibold text-[var(--gov-text)]">{post.text}</p>
          <div className="mt-2 flex items-center gap-3 text-xs text-[var(--gov-muted)]">
            <span>{post.views}</span>
            <span>{post.comments} {t('comments')}</span>
          </div>
          {renderBadgeRow(post)}
        </div>
      );
    }

    if (post.platform === 'facebook') {
      return (
        <div className="h-full rounded-xl bg-white p-4 shadow-md transition hover:shadow-lg">
          <div className="mb-3 flex items-center gap-2">
            <Facebook className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm font-semibold text-[var(--gov-text)]">{post.name}</p>
              <p className="text-xs text-[var(--gov-muted)]">{t('Facebook Page')}</p>
            </div>
          </div>
          <img
            src={post.image}
            alt="Facebook post"
            className="mb-3 h-40 w-full rounded-lg object-cover"
            onError={(event) => {
              event.currentTarget.src = imageFallback;
            }}
          />
          <p className="text-sm leading-relaxed text-[var(--gov-text)]">{post.text}</p>
          <div className="mt-3 flex items-center gap-4 text-xs text-[var(--gov-muted)]">
            <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" />{post.likes} {t('reactions')}</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{post.comments} comments</span>
          </div>
          {renderBadgeRow(post)}
        </div>
      );
    }

    return (
      <div className="h-full rounded-xl bg-white p-4 shadow-md transition hover:shadow-lg">
        <div className="mb-3 flex items-center gap-2">
          <CircleDot className="h-5 w-5 text-orange-500" />
          <div>
            <p className="text-sm font-semibold text-[var(--gov-text)]">{post.username}</p>
            <p className="text-xs text-[var(--gov-muted)]">{t('Reddit')}</p>
          </div>
        </div>
        <img
          src={post.image}
          alt="Reddit post"
          className="mb-3 h-40 w-full rounded-lg object-cover"
          onError={(event) => {
            event.currentTarget.src = imageFallback;
          }}
        />
        <p className="text-sm font-semibold leading-relaxed text-[var(--gov-text)]">{post.text}</p>
        <div className="mt-3 flex items-center gap-4 text-xs text-[var(--gov-muted)]">
          <span>{post.upvotes} {t('upvotes')}</span>
          <span>{post.comments} {t('comments')}</span>
        </div>
        {renderBadgeRow(post)}
      </div>
    );
  };

  return (
    <section className="relative overflow-hidden bg-[#162c8a] py-8 sm:py-10">
      <div className="pointer-events-none absolute left-0 top-6 opacity-10" aria-hidden="true">
        <svg width="190" height="190" viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="110" cy="110" r="95" stroke="white" strokeWidth="2" />
          <circle cx="110" cy="110" r="65" stroke="white" strokeWidth="2" />
          <circle cx="110" cy="110" r="35" stroke="white" strokeWidth="2" />
        </svg>
      </div>

      <div className="pointer-events-none absolute bottom-6 right-0 opacity-10" aria-hidden="true">
        <svg width="210" height="210" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 140H220" stroke="white" strokeWidth="2" />
          <path d="M20 100H220" stroke="white" strokeWidth="2" />
          <path d="M120 20V220" stroke="white" strokeWidth="2" />
          <rect x="70" y="70" width="100" height="100" stroke="white" strokeWidth="2" />
        </svg>
      </div>

      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="relative z-10">
          <div className="mb-3 text-center">
            <h2 className="text-2xl font-bold tracking-wide text-white">{t('Social Media Pulse')}</h2>
            <p className="mt-1 text-sm text-blue-200">{t('Trending discussions across platforms')}</p>
          </div>

          <div className="mb-2 flex justify-end gap-2">
            <button
              onClick={() => scrollByCards('left')}
              className="rounded-full bg-white p-2.5 text-[var(--gov-navy)] shadow-md transition hover:scale-105"
              aria-label="Scroll social posts left"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() => scrollByCards('right')}
              className="rounded-full bg-white p-2.5 text-[var(--gov-navy)] shadow-md transition hover:scale-105"
              aria-label="Scroll social posts right"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="overflow-hidden">
            <div ref={scrollRef} className="no-scrollbar flex gap-5 overflow-x-auto pb-1 scroll-smooth">
              {socialPosts.map((post) => (
                <article key={post.id} className="w-[305px] flex-shrink-0">
                  {renderPlatformCard(post)}
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
