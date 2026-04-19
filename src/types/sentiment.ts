/**
 * Sentiment and Emotion Type Definitions
 * For use with Hugging Face AI sentiment analysis
 */

export type SentimentLabel = 'positive' | 'neutral' | 'negative';

export type EmotionLabel = 'anger' | 'joy' | 'fear' | 'sadness' | 'surprise' | 'disgust' | 'neutral';

export interface EmotionBreakdown {
  anger: number;     // Percentage 0-100
  joy: number;       // Percentage 0-100
  fear: number;      // Percentage 0-100
  sadness: number;   // Percentage 0-100
  surprise: number;  // Percentage 0-100
  disgust: number;   // Percentage 0-100
  neutral: number;   // Percentage 0-100
}

export interface SentimentDetails {
  method?: string;
  model?: string;
  is_multilingual?: boolean;
  sentiment_score?: number;
  emotion?: EmotionLabel;
  emotion_confidence?: number;
  all_emotions?: Array<{ label: EmotionLabel; score: number }>;
  entities?: {
    parties?: string[];
    politicians?: string[];
    constituencies?: string[];
  };
}

export interface YouTubeVideo {
  video_id: string;
  title: string;
  channel: string;
  channel_id: string;
  thumbnail: string;
  video_url: string;
  comment_count: number;
  positive_count: number;
  neutral_count: number;
  negative_count: number;
  sentiment_score: string;
  avg_confidence: string;
  overall_sentiment: SentimentLabel;
  latest_comment_at: string;
  fetched_at: string;
  constituency_ids: number[];
  politicians: string[];
  parties: string[];
  emotion_breakdown: EmotionBreakdown;
  dominant_emotion: EmotionLabel;
}

export interface EmotionCardData {
  label: EmotionLabel;
  percentage: number;
  count: number;
  color: string;
  icon: string;
  trend?: number; // Percentage change from previous period
}

export interface ConstituencySentiment {
  constituency_id: number;
  constituency_name: string;
  sentiment_score: number;
  positive_percentage: number;
  neutral_percentage: number;
  negative_percentage: number;
  emotion_breakdown: EmotionBreakdown;
  dominant_emotion: EmotionLabel;
  total_mentions: number;
  last_updated: string;
}
