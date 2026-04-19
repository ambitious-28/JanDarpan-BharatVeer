import { useEffect, useState } from 'react';
import { Youtube, ThumbsUp, ThumbsDown, MessageCircle, AlertCircle, Flame, Smile, Frown, Meh, Zap, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import type { YouTubeVideo, EmotionLabel } from '../types/sentiment';
import { useLanguage } from '../i18n/LanguageContext';
import CACHED from '@/data/cache/youtube-videos.json';

interface YouTubeVideoGridProps {
  limit?: number;
  constituencyId?: number;
}

export const YouTubeVideoGrid = ({ limit = 9, constituencyId }: YouTubeVideoGridProps) => {
  const { t } = useLanguage();
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  // Fetch videos from API
  const fetchVideos = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: '0',
        sort: 'comment_count',
        order: 'DESC'
      });

      if (constituencyId) {
        params.append('constituency_id', constituencyId.toString());
      }

      const response = await fetch(
        `http://localhost:3002/api/youtube/videos?${params}`
      );

      if (!response.ok) throw new Error('Failed to fetch videos');

      const data = await response.json();
      setVideos(data.videos || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching YouTube videos:', err);
      console.warn('[Cache] Using cached data');
      setVideos((CACHED as any).videos || []);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and 5-minute polling
  useEffect(() => {
    fetchVideos();
    const interval = setInterval(fetchVideos, 5 * 60 * 1000); // 5 minutes
    return () => clearInterval(interval);
  }, [constituencyId, limit]);

  // Sentiment badge color mapping
  const getSentimentStyles = (sentiment: 'positive' | 'neutral' | 'negative') => {
    const styles = {
      positive: 'bg-green-100 text-green-700 border border-green-200',
      neutral: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
      negative: 'bg-red-100 text-red-700 border border-red-200',
    };
    return styles[sentiment] || styles.neutral;
  };

  // Emotion styling and icons
  const getEmotionStyles = (emotion: EmotionLabel) => {
    const styles = {
      anger: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', icon: Flame },
      joy: { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200', icon: Smile },
      fear: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200', icon: Zap },
      sadness: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200', icon: Frown },
      surprise: { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200', icon: Zap },
      disgust: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200', icon: Trash2 },
      neutral: { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200', icon: Meh },
    };
    return styles[emotion] || styles.neutral;
  };

  // Format numbers (1234 -> 1.2k)
  const formatNumber = (num: number): string => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  // Loading state
  if (loading) {
    return (
      <section className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Youtube className="mx-auto h-12 w-12 animate-pulse text-red-600" />
            <p className="mt-4 text-sm text-[var(--gov-muted)]">{t('Loading YouTube videos...')}</p>
          </div>
        </div>
      </section>
    );
  }

  // Error state
  if (error) {
    return (
      <section className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <div>
              <h3 className="text-sm font-semibold text-red-800">{t('Error Loading Videos')}</h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Empty state
  if (videos.length === 0) {
    return (
      <section className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-bold text-[var(--gov-navy)]">
          {t('YouTube Sentiment Monitor')}
        </h2>
        <div className="rounded-xl border border-[var(--gov-border)] bg-white p-8 text-center">
          <Youtube className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-semibold text-[var(--gov-text)]">
            {t('No videos available yet')}
          </h3>
          <p className="mt-2 text-sm text-[var(--gov-muted)]">
            {t('YouTube monitoring is active. Videos will appear once comments are analyzed.')}
          </p>
        </div>
      </section>
    );
  }

  // Calculate total stats
  const videosPerPage = 3;
  const totalPages = Math.ceil(videos.length / videosPerPage);
  const currentVideos = videos.slice(page * videosPerPage, (page + 1) * videosPerPage);

  const totalComments = videos.reduce((sum, v) => sum + v.comment_count, 0);
  const totalPositive = videos.reduce((sum, v) => sum + v.positive_count, 0);
  const totalNegative = videos.reduce((sum, v) => sum + v.negative_count, 0);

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

      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-wide text-white">
            {t('YouTube Sentiment Monitor')}
          </h2>
          <p className="mt-1 text-sm text-blue-200">
            {t('Public opinion analysis from')} {videos.length} {t('recent video')}{videos.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2 text-blue-200">
            <Youtube className="h-5 w-5 text-red-400" />
            <span className="font-semibold text-white">{formatNumber(totalComments)} {t('comments')}</span>
          </div>
          <div className="flex items-center gap-2">
            <ThumbsUp className="h-4 w-4 text-green-400" />
            <span className="font-semibold text-green-300">{formatNumber(totalPositive)}</span>
          </div>
          <div className="flex items-center gap-2">
            <ThumbsDown className="h-4 w-4 text-red-400" />
            <span className="font-semibold text-red-300">{formatNumber(totalNegative)}</span>
          </div>
        </div>
      </div>

      {/* Video Carousel */}
      <div className="relative flex items-center gap-3">
        {/* Left Arrow */}
        <button
          onClick={() => setPage((p) => p - 1)}
          disabled={page === 0}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--gov-border)] bg-white shadow-sm transition-all hover:bg-[var(--gov-soft)] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5 text-[var(--gov-navy)]" />
        </button>

        <div className="grid min-w-0 flex-1 gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {currentVideos.map((video) => {
          const total = video.comment_count;
          const positivePct = total > 0 ? ((video.positive_count / total) * 100).toFixed(0) : 0;

          return (
            <article
              key={video.video_id}
              className="group overflow-hidden rounded-xl border border-[var(--gov-border)] bg-white shadow-sm transition-all hover:shadow-md"
            >
              {/* Embedded YouTube iframe */}
              <div className="relative aspect-video bg-gray-100">
                <iframe
                  src={`https://www.youtube.com/embed/${video.video_id}`}
                  title={video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                  loading="lazy"
                />
              </div>

              {/* Video metadata */}
              <div className="p-4">
                {/* Video Title */}
                <h3 className="mb-2 line-clamp-2 text-sm font-semibold leading-tight text-[var(--gov-text)]">
                  {video.title}
                </h3>

                {/* Channel Name */}
                <p className="mb-3 text-xs text-[var(--gov-muted)]">
                  {video.channel}
                </p>

                {/* Sentiment Badge */}
                <div className="mb-3 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${getSentimentStyles(
                      video.overall_sentiment
                    )}`}
                  >
                    {video.overall_sentiment.charAt(0).toUpperCase() + video.overall_sentiment.slice(1)} ({positivePct}%)
                  </span>
                </div>

                {/* Emotion Breakdown */}
                {video.emotion_breakdown && video.dominant_emotion && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {Object.entries(video.emotion_breakdown)
                      .filter(([, percentage]) => percentage > 5) // Only show emotions > 5%
                      .sort(([, a], [, b]) => b - a) // Sort by percentage descending
                      .slice(0, 3) // Show top 3 emotions
                      .map(([emotion, percentage]) => {
                        const emotionStyle = getEmotionStyles(emotion as EmotionLabel);
                        const Icon = emotionStyle.icon;
                        return (
                          <span
                            key={emotion}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${emotionStyle.bg} ${emotionStyle.text} ${emotionStyle.border}`}
                          >
                            <Icon className="h-3 w-3" />
                            {emotion.charAt(0).toUpperCase() + emotion.slice(1)} {percentage}%
                          </span>
                        );
                      })}
                  </div>
                )}

                {/* Politicians/Parties Tags */}
                {video.politicians && video.politicians.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-1">
                    {video.politicians.slice(0, 2).map((politician, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs text-blue-700"
                      >
                        {politician}
                      </span>
                    ))}
                  </div>
                )}

                {/* Engagement Metrics */}
                <div className="flex items-center gap-4 border-t border-[var(--gov-border)] pt-3 text-xs text-[var(--gov-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {video.comment_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="h-3.5 w-3.5 text-green-600" />
                    {video.positive_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ThumbsDown className="h-3.5 w-3.5 text-red-600" />
                    {video.negative_count}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

        {/* Right Arrow */}
        <button
          onClick={() => setPage((p) => p + 1)}
          disabled={page >= totalPages - 1}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--gov-border)] bg-white shadow-sm transition-all hover:bg-[var(--gov-soft)] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5 text-[var(--gov-navy)]" />
        </button>
      </div>

      {/* Page dots + footer */}
      <div className="mt-4 flex flex-col items-center gap-2">
        <div className="flex gap-1.5">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i)}
              className={`h-2 rounded-full transition-all ${
                i === page ? 'w-6 bg-white' : 'w-2 bg-blue-400/40 hover:bg-blue-300/60'
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-blue-200">
          Showing {page * videosPerPage + 1}–{Math.min((page + 1) * videosPerPage, videos.length)} of {videos.length} videos by comment volume
        </p>
      </div>
      </div>
    </section>
  );
};
