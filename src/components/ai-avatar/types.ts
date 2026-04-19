export type Sentiment = 'positive' | 'neutral' | 'negative';

export interface TranscriptMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  sentiment: Sentiment;
}

export const severityStyles = {
  negative: { border: 'border-l-4 border-red-500', trend: 'text-red-600 bg-red-50', dot: 'bg-red-500' },
  neutral: { border: 'border-l-4 border-yellow-500', trend: 'text-yellow-700 bg-yellow-50', dot: 'bg-yellow-500' },
  positive: { border: 'border-l-4 border-green-500', trend: 'text-green-600 bg-green-50', dot: 'bg-green-500' },
};

export function classifySentiment(text: string): Sentiment {
  const lower = text.toLowerCase();
  const negWords = ['drop', 'decline', 'negative', 'crisis', 'concern', 'opposition', 'threat', 'risk', 'problem', 'issue', 'falling', 'worse'];
  const posWords = ['positive', 'improving', 'growth', 'recovery', 'success', 'increase', 'rising', 'strong', 'opportunity', 'momentum'];
  const negScore = negWords.filter((w) => lower.includes(w)).length;
  const posScore = posWords.filter((w) => lower.includes(w)).length;
  if (negScore > posScore) return 'negative';
  if (posScore > negScore) return 'positive';
  return 'neutral';
}
