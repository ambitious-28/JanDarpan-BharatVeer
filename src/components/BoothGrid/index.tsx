import { BoothData } from '../../data/sentimentHelpers';
import { useLanguage } from '../../i18n/LanguageContext';

interface BoothGridProps {
  booths: BoothData[];
  selectedBoothId: string | null;
  onSelectBooth: (booth: BoothData) => void;
}

const getToneColors = (label: BoothData['label']) => {
  if (label === 'Positive') {
    return { bg: '#dcfce7', text: '#166534', border: '#22c55e' };
  }

  if (label === 'Neutral') {
    return { bg: '#fef9c3', text: '#854d0e', border: '#f59e0b' };
  }

  if (label === 'Swing') {
    return { bg: '#ede9fe', text: '#4c1d95', border: '#8b5cf6' };
  }

  return { bg: '#fee2e2', text: '#991b1b', border: '#ef4444' };
};

export const BoothGrid = ({ booths, selectedBoothId, onSelectBooth }: BoothGridProps) => {
  const { t } = useLanguage();
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-[#e5e7eb] bg-white p-3 text-[11px] text-[#6b7280]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: '#22c55e' }} /> {t('Positive')} (65%+)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: '#f59e0b' }} /> {t('Neutral')} (50–64%)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: '#8b5cf6' }} /> {t('Swing')} (42–49%)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: '#ef4444' }} /> {t('At Risk')} (&lt;42%)
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-5">
        {booths.map((booth) => {
          const tones = getToneColors(booth.label);
          const isSelected = booth.id === selectedBoothId;

          return (
            <button
              key={booth.id}
              type="button"
              onClick={() => onSelectBooth(booth)}
              className="rounded-lg border bg-white p-3 text-left transition duration-150 hover:scale-[1.05]"
              style={{
                borderColor: isSelected ? tones.border : '#e5e7eb',
                backgroundColor: tones.bg,
              }}
            >
              <p className="text-[12px] font-medium text-[#111827]">{booth.id}</p>
              <p className="text-[16px] font-semibold" style={{ color: tones.text }}>
                {booth.score}%
              </p>
              <p className="text-[10px]" style={{ color: tones.text }}>
                {t(booth.label)}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
