import { getSentimentLabel } from '../../data/sentimentHelpers';
import { useLanguage } from '../../i18n/LanguageContext';

interface SentimentPillProps {
  score: number;
}

export const SentimentPill = ({ score }: SentimentPillProps) => {
  const sentiment = getSentimentLabel(score);

  return (
    <span
      className="inline-flex items-center rounded-[10px] border px-2 py-0.5 text-[10px] font-medium"
      style={{
        color: sentiment.text,
        borderColor: sentiment.color,
        backgroundColor: sentiment.fill,
      }}
    >
      {sentiment.label}
    </span>
  );
};
