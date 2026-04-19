import { useMemo, useState } from 'react';
import { Constituency } from '../../data/delhiConstituencies';
import { BoothData, buildOutreachPrompt, getBoothDetail, getSentimentLabel } from '../../data/sentimentHelpers';
import { useLanguage } from '../../i18n/LanguageContext';

interface BoothDetailPanelProps {
  constituency: Constituency;
  booth: BoothData;
}

export const BoothDetailPanel = ({ constituency, booth }: BoothDetailPanelProps) => {
  const { t } = useLanguage();
  const [showPrompt, setShowPrompt] = useState(false);
  const detail = useMemo(() => getBoothDetail(constituency, booth), [constituency, booth]);
  const sentimentMeta = getSentimentLabel(booth.score);
  const prompt = buildOutreachPrompt(constituency, detail);

  return (
    <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-white p-4">
      <div className="border-b border-[#e5e7eb] pb-3">
        <p className="text-[14px] font-medium text-[#111827]">
          {booth.id} · {t(constituency.name)} · {t(constituency.district)}
        </p>
        <p className="mt-1 text-[12px] text-[#4b5563]">
          {t('Sentiment')}: {booth.score}%{' '}
          <span
            className="rounded-[10px] px-2 py-0.5 text-[10px] font-medium"
            style={{ backgroundColor: sentimentMeta.fill, color: sentimentMeta.text }}
          >
            {t(booth.label)}
          </span>{' '}
          <span className={booth.weeklyChange >= 0 ? 'text-[#16a34a]' : 'text-[#dc2626]'}>
            {booth.weeklyChange >= 0 ? '↑' : '↓'} {booth.weeklyChange >= 0 ? '+' : ''}
            {booth.weeklyChange}% {t('vs last week')}
          </span>
        </p>
      </div>

      <div className="mt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">{t('Booth Snapshot')}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
          <div className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-2.5">
            <p className="text-[10px] text-[#6b7280]">{t('Est. Voters')}</p>
            <p className="text-[13px] font-medium text-[#111827]">~{detail.estimatedVoters.toLocaleString('en-IN')}</p>
          </div>
          <div className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-2.5">
            <p className="text-[10px] text-[#6b7280]">{t('Signals Tracked')}</p>
            <p className="text-[13px] font-medium text-[#111827]">{detail.signalsTracked}</p>
          </div>
          <div className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-2.5">
            <p className="text-[10px] text-[#6b7280]">{t('Party Leaning')}</p>
            <p className="text-[13px] font-medium text-[#111827]">{t(detail.partyLeaning)}</p>
          </div>
          <div className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-2.5">
            <p className="text-[10px] text-[#6b7280]">{t('Opp. Presence')}</p>
            <p className="text-[13px] font-medium text-[#111827]">{t(detail.oppositionPresence)}</p>
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-[#e5e7eb] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">{t('Top Issues In This Booth')}</p>
        <div className="mt-2 space-y-2">
          {detail.topIssues.map((issue) => (
            <div key={issue.issue} className="flex items-center gap-2 text-[12px]">
              <span className="w-40 truncate text-[#111827]">{t(issue.issue)}</span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#f3f4f6]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${issue.percentage}%`,
                    backgroundColor: issue.tone === 'Positive' ? '#22c55e' : '#ef4444',
                  }}
                />
              </div>
              <span className="text-[11px] text-[#6b7280]">
                {issue.percentage}% ({t(issue.tone)})
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-[#e5e7eb] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">{t('Recent Signals From This Booth Area')}</p>
        <div className="mt-2 space-y-1 text-[12px] text-[#374151]">
          {detail.recentSignals.map((signal) => (
            <p key={`${signal.source}-${signal.time}`}>
              <span className="font-medium">{t(signal.source)}</span> {t(signal.text)} — {t(signal.time)}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-[#e5e7eb] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">{t('Outreach Recommendation (AI-generated label)')}</p>
        <p className="mt-1 text-[12px] text-[#111827]">{t('Status')}: {t(detail.outreachStatus)}</p>
        <p className="text-[12px] text-[#4b5563]">
          {t('Priority')}: {t(detail.outreachPriority)} · {t('Suggested action')}: {t(detail.outreachAction)}
        </p>
        <p className="text-[12px] text-[#4b5563]">{t('Messaging focus')}: {t(detail.outreachFocus)}</p>
      </div>

      <div className="mt-4 border-t border-[#e5e7eb] pt-3">
        <button
          type="button"
          onClick={() => setShowPrompt((prev) => !prev)}
          className="text-[12px] font-medium text-[#1f2e45] underline-offset-2 hover:underline"
        >
          {t('[ Generate full outreach plan for this booth ↗ ]')}
        </button>

        {showPrompt && (
          <div className="mt-3 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-3">
            <p className="mb-2 text-[11px] font-medium text-[#374151]">{t('Pre-filled API prompt')}:</p>
            <p className="whitespace-pre-line text-[11px] text-[#4b5563]">{prompt}</p>
          </div>
        )}
      </div>
    </div>
  );
};
