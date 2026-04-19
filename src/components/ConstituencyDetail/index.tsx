import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  ArrowLeft,
  AtSign,
  Facebook,
  Instagram,

  ShieldAlert,
  Sparkles,
  X,
  Youtube,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Constituency } from '../../data/delhiConstituencies';
import {
  formatLakh,
  getApprovalScore,
  getIssueDrivers,
  getIssueDriversAsync,
  getOppositionActors,
  getOppositionActorsAsync,
  getPartyColor,
  getSentimentScore,
  getTrendingPosts,
  getTrendingPostsAsync,
  getWeeklyChange,
} from '../../data/sentimentHelpers';
import { TabBar } from '../TabBar';

export type DashboardTab = 'issues' | 'posts' | 'opposition';

interface ConstituencyDetailProps {
  constituency: Constituency;
  selectedTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onBack: () => void;
}

const getInitials = (name: string): string =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');

const getIssueBand = (percentage: number, tone: 'Negative' | 'Positive') => {
  if (tone === 'Negative') {
    if (percentage >= 75) return { label: 'Critical', className: 'border-rose-300 bg-rose-100 text-rose-800' };
    if (percentage >= 62) return { label: 'High pressure', className: 'border-amber-300 bg-amber-100 text-amber-800' };
    return { label: 'Watchlist', className: 'border-slate-200 bg-slate-100 text-slate-700' };
  }
  if (percentage >= 72) return { label: 'Strong support', className: 'border-emerald-300 bg-emerald-100 text-emerald-800' };
  if (percentage >= 60) return { label: 'Growing', className: 'border-blue-200 bg-blue-100 text-blue-700' };
  return { label: 'Emerging', className: 'border-slate-200 bg-slate-100 text-slate-700' };
};

const getSourceMeta = (source: 'Twitter/X' | 'Facebook' | 'YouTube' | 'Instagram' | 'News') => {
  if (source === 'Instagram') return { icon: <Instagram className="h-3.5 w-3.5" />, className: 'bg-pink-50 text-pink-700 border-pink-200' };
  if (source === 'YouTube') return { icon: <Youtube className="h-3.5 w-3.5" />, className: 'bg-red-50 text-red-700 border-red-200' };
  if (source === 'Facebook') return { icon: <Facebook className="h-3.5 w-3.5" />, className: 'bg-blue-50 text-blue-700 border-blue-200' };
  if (source === 'News') return { icon: <Sparkles className="h-3.5 w-3.5" />, className: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  return { icon: <AtSign className="h-3.5 w-3.5" />, className: 'bg-sky-50 text-sky-700 border-sky-200' };
};

const getToneChipClass = (tone: 'Negative' | 'Positive' | 'Neutral') => {
  if (tone === 'Positive') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  if (tone === 'Neutral') return 'bg-slate-100 text-slate-700 border-slate-200';
  return 'bg-rose-100 text-rose-700 border-rose-200';
};

const inferIssueFromText = (text: string): string => {
  const n = text.toLowerCase();
  if (n.includes('water') || n.includes('paani')) return 'Water Supply';
  if (n.includes('electric') || n.includes('power')) return 'Electricity';
  if (n.includes('metro') || n.includes('transport') || n.includes('bus')) return 'Transport';
  if (n.includes('job') || n.includes('unemployment')) return 'Employment';
  if (n.includes('clinic') || n.includes('hospital')) return 'Healthcare';
  if (n.includes('road') || n.includes('flyover')) return 'Roads';
  return 'Civic Services';
};

export const ConstituencyDetail = ({
  constituency,
  selectedTab,
  onSelectTab,
  onBack,
}: ConstituencyDetailProps) => {
  const { t } = useLanguage();
  const sentimentScore = getSentimentScore(constituency);
  const weeklyChange = getWeeklyChange(constituency);
  const approval = getApprovalScore(constituency);

  const [issueDrivers, setIssueDrivers] = useState(() => getIssueDrivers(constituency));
  const [posts, setPosts] = useState(() => getTrendingPosts(constituency));
  const [oppositionActors, setOppositionActors] = useState(() => getOppositionActors(constituency));

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getIssueDriversAsync(constituency),
      getTrendingPostsAsync(constituency),
      getOppositionActorsAsync(constituency),
    ]).then(([issues, trending, opposition]) => {
      if (cancelled) return;
      setIssueDrivers(issues);
      setPosts(trending);
      setOppositionActors(opposition);
    });

    return () => { cancelled = true; };
  }, [constituency.id]);

  const topRisk = [...issueDrivers.negative].sort((a, b) => b.percentage - a.percentage)[0];
  const topOpportunity = [...issueDrivers.positive].sort((a, b) => b.percentage - a.percentage)[0];

  return (
    <section className="w-full px-3 py-3">
      {/* Header bar */}
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--gov-muted)] transition hover:text-[var(--gov-navy)]">
          <ArrowLeft className="h-3.5 w-3.5" /> {t('Back')}
        </button>
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-lg border border-[var(--gov-border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--gov-text)] transition hover:bg-[var(--gov-soft)]">
          {t('Close')} <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main card */}
      <div className="overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-white shadow-sm">

        {/* Navy header */}
        <div className="bg-gradient-to-br from-[var(--gov-navy)] to-[#0f2a4a] px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-white">{t(constituency.name)}</h1>
              <p className="mt-0.5 text-xs text-white/60">
                {t('AC')} {constituency.id} · {t(constituency.district)}
                {constituency.reserved ? ` · ${t('SC Reserved')}` : ''}
              </p>
              <p className="mt-1 text-sm text-white/80">
                {t('MLA')}: <span className="font-semibold text-white">{constituency.mla}</span> ({t(constituency.party)})
              </p>
            </div>

            {/* Sentiment score card */}
            <div className="min-w-[160px] rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">{t('Sentiment')}</p>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="text-2xl font-bold tabular-nums text-white">{sentimentScore}%</span>
              </div>
              <p className={`mt-0.5 flex items-center gap-1 text-xs font-semibold ${weeklyChange >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {weeklyChange >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                {weeklyChange >= 0 ? '+' : ''}{weeklyChange}% {t('this week')}
              </p>
              <div className="mt-1 flex gap-3 text-[11px] text-white/60">
                <span>{t('Approval')} <span className="font-semibold text-white/90">{approval}%</span></span>
                <span>{t('Voters')} <span className="font-semibold text-white/90">{formatLakh(constituency.voters)}</span></span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-[var(--gov-border)] px-3 pt-2">
          <TabBar<DashboardTab>
            tabs={[
              { key: 'issues', label: t('Key Issues') },
              { key: 'posts', label: t('Trending Posts') },
              { key: 'opposition', label: t('Opposition') },
            ]}
            activeTab={selectedTab}
            onChange={onSelectTab}
          />
        </div>

        {/* Tab content */}
        <div className="p-3">
          {selectedTab === 'issues' && (
            <div className="space-y-3">
              {/* Highlight */}
              <div className="flex items-center gap-2 rounded-xl border border-[var(--gov-border)] bg-[var(--gov-soft)]/30 px-3 py-2 text-xs text-slate-700">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--gov-saffron)]" />
                <span>
                  {t('Top concern')}: <strong className="text-rose-700">{t(topRisk?.issue ?? 'N/A')}</strong> ({topRisk?.percentage ?? 0}%)
                  {' · '}
                  {t('Top positive')}: <strong className="text-emerald-700">{t(topOpportunity?.issue ?? 'N/A')}</strong> ({topOpportunity?.percentage ?? 0}%)
                </span>
              </div>

              {/* Driver cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-rose-200/60 bg-white p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                      <ShieldAlert className="h-3.5 w-3.5" /> {t('Top Concerns')}
                    </h3>
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-700">{t('Issues')}</span>
                  </div>
                  <div className="space-y-1.5">
                    {issueDrivers.negative.slice().sort((a, b) => b.percentage - a.percentage).map((item, idx) => {
                      const band = getIssueBand(item.percentage, 'Negative');
                      return (
                        <div key={item.issue} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/50 px-2 py-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[9px] font-bold text-slate-400">#{idx + 1}</span>
                            <p className="text-xs font-semibold text-slate-900 truncate">{t(item.issue)}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            <span className="text-sm font-bold tabular-nums text-rose-600">{item.percentage}%</span>
                            <span className={`rounded-full border px-1.5 py-0.5 text-[8px] font-bold ${band.className}`}>{t(band.label)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200/60 bg-white p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <Sparkles className="h-3.5 w-3.5" /> {t("What's Working")}
                    </h3>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">{t('Strengths')}</span>
                  </div>
                  <div className="space-y-1.5">
                    {issueDrivers.positive.slice().sort((a, b) => b.percentage - a.percentage).map((item, idx) => {
                      const band = getIssueBand(item.percentage, 'Positive');
                      return (
                        <div key={item.issue} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/50 px-2 py-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[9px] font-bold text-slate-400">#{idx + 1}</span>
                            <p className="text-xs font-semibold text-slate-900 truncate">{t(item.issue)}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            <span className="text-sm font-bold tabular-nums text-emerald-600">{item.percentage}%</span>
                            <span className={`rounded-full border px-1.5 py-0.5 text-[8px] font-bold ${band.className}`}>{t(band.label)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedTab === 'posts' && (
            <div className="grid grid-cols-2 gap-2">
              {posts.slice(0, 4).map((post, idx) => {
                const sourceMeta = getSourceMeta(post.source);
                const issueTag = inferIssueFromText(post.text);
                const toneClass = getToneChipClass(post.tone);
                return (
                  <article key={`${post.source}-${idx}`} className="rounded-lg border border-[var(--gov-border)] bg-white p-2.5 transition hover:shadow-md">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${sourceMeta.className}`}>
                        {sourceMeta.icon} {t(post.source)}
                      </span>
                      <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${toneClass}`}>{t(post.tone)}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-slate-900">{t(post.text)}</p>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                      <span>{t(post.engagement)}</span>
                      <span>{t(post.timestamp)}</span>
                    </div>
                    <div className="mt-1 flex gap-1">
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700">{t(issueTag)}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {selectedTab === 'opposition' && (
            <div className="space-y-1.5">
              {oppositionActors.map((actor) => (
                <article key={actor.name} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gov-border)] bg-white px-3 py-2 transition hover:shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ backgroundColor: getPartyColor(actor.party) }}>
                      {getInitials(actor.name)}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{actor.name} <span className="font-normal text-slate-400">· {t(actor.party)} · {t(actor.reach)}</span></p>
                      <p className="text-[11px] text-slate-500">{t(actor.activity)}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    actor.impact.includes('-9') ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : actor.impact.includes('-4') ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}>
                    {t(actor.impact)}
                  </span>
                </article>
              ))}
              <div className="flex items-center gap-2 rounded-lg border border-[var(--gov-border)] bg-[var(--gov-soft)]/30 px-2.5 py-1.5 text-[10px] text-slate-500">
                <AlertCircle className="h-3 w-3 shrink-0" />
                {t('Based on rally activity, social media mentions, and on-ground campaign visibility.')}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
