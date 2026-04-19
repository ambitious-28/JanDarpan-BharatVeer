import { Constituency } from '../../data/delhiConstituencies';
import { getPartyColor, getSentimentLabel } from '../../data/sentimentHelpers';
import bjpLogo from '../../assets/party-logos/bjp.png';
import aapLogo from '../../assets/party-logos/aap.png';
import { useLanguage } from '../../i18n/LanguageContext';

interface ConstituencyCardProps {
  constituency: Constituency;
  sentimentScore: number;
  onSelect: (constituency: Constituency) => void;
  isSelected?: boolean;
}

const partyLogos: Record<string, string> = { BJP: bjpLogo, AAP: aapLogo };

export const ConstituencyCard = ({ constituency, sentimentScore, onSelect, isSelected = false }: ConstituencyCardProps) => {
  const { t } = useLanguage();
  const sentiment = getSentimentLabel(sentimentScore);
  const partyLogoSrc = partyLogos[constituency.party];
  const partyColor = getPartyColor(constituency.party);

  const sentimentColor =
    sentiment.label === 'Positive' ? 'text-emerald-600'
    : sentiment.label === 'Neutral' ? 'text-amber-600'
    : sentiment.label === 'Swing' ? 'text-violet-600'
    : 'text-rose-600';

  const sentimentBadge =
    sentiment.label === 'Positive' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : sentiment.label === 'Neutral' ? 'bg-amber-50 text-amber-700 border-amber-200'
    : sentiment.label === 'Swing' ? 'bg-violet-50 text-violet-700 border-violet-200'
    : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <button
      type="button"
      onClick={() => onSelect(constituency)}
      className={`group w-full text-left overflow-hidden rounded-xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        isSelected
          ? 'border-[var(--gov-saffron)] shadow-md ring-1 ring-[var(--gov-saffron)]/30'
          : 'border-[var(--gov-border)] shadow-sm'
      }`}
    >
      {/* Party color accent */}
      <div className="h-[3px] w-full" style={{ backgroundColor: partyColor }} />

      <div className="flex flex-col gap-2.5 p-3">
        {/* Top: Party logo + badge */}
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50">
            {partyLogoSrc ? (
              <img src={partyLogoSrc} alt={constituency.party} className="h-8 w-8 object-contain" />
            ) : (
              <span className="text-xs font-bold text-slate-500">{constituency.party}</span>
            )}
          </div>
          <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${sentimentBadge}`}>
            {t(sentiment.label)}
          </span>
        </div>

        {/* Middle: Name + Score */}
        <div className="flex items-end justify-between gap-2">
          <p className="text-[15px] font-bold leading-tight text-slate-900">{t(constituency.name)}</p>
          <span className={`text-xl font-bold tabular-nums shrink-0 ${sentimentColor}`}>{sentimentScore}%</span>
        </div>

        {/* Bottom: District + MLA */}
        <div className="min-w-0">
          <p className="truncate text-xs text-slate-400">{t(constituency.district)}</p>
          <p className="truncate text-xs font-medium text-slate-600">{constituency.mla}</p>
        </div>
      </div>
    </button>
  );
};
