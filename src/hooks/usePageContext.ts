import { useLocation } from 'react-router-dom';

const PAGE_CONTEXT: Record<string, string> = {
  '/home': 'The user is on the Home page showing overall political sentiment metrics, trending issues, and social media highlights.',
  '/event-impact': 'The user is viewing Event Impact Analysis — how specific political events affect public sentiment.',
  '/heatmaps': 'The user is on the Heatmaps Command Center — geographic sentiment distribution across Indian regions.',
  '/constituency-dashboard': 'The user is viewing the Constituency Dashboard with booth-level data and local sentiment analysis.',
  '/field-feedback': 'The user is on Public Issue Feedback — ground-level field intelligence and citizen complaints.',
  '/sentiment-intelligence': 'The user is viewing Sentiment Intelligence — deep trend analysis and sentiment time-series data.',
  '/ai-insights': 'The user is on AI Insights — AI-generated strategic observations and messaging themes.',
};

export function usePageContext() {
  const { pathname } = useLocation();
  return {
    pathname,
    pageDescription: PAGE_CONTEXT[pathname] || null,
  };
}
