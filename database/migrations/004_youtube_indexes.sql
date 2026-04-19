/**
 * YouTube Performance Indexes Migration
 *
 * Creates indexes for fast YouTube video and comment queries
 * Optimizes JSONB queries on sentiment_details field
 */

-- Index for fast video_id lookup in sentiment_details JSONB
-- Used by /api/youtube/videos endpoint for grouping comments by video
CREATE INDEX IF NOT EXISTS idx_social_youtube_video_id
  ON social_media_mentions ((sentiment_details->>'video_id'))
  WHERE platform = 'youtube';

-- GIN index for general JSONB queries on sentiment_details
-- Allows fast queries on any JSONB field in sentiment_details
CREATE INDEX IF NOT EXISTS idx_social_sentiment_details_gin
  ON social_media_mentions USING GIN (sentiment_details)
  WHERE platform = 'youtube';

-- Index for YouTube platform filtering with posted_at ordering
-- Optimizes queries that filter by platform and sort by date
CREATE INDEX IF NOT EXISTS idx_social_youtube_posted
  ON social_media_mentions (posted_at DESC)
  WHERE platform = 'youtube';

-- Composite index for constituency-specific YouTube queries
-- Optimizes filtering by both constituency and platform
CREATE INDEX IF NOT EXISTS idx_social_youtube_constituency
  ON social_media_mentions (constituency_id, posted_at DESC)
  WHERE platform = 'youtube';

-- Index for sentiment filtering on YouTube data
-- Speeds up queries that filter by sentiment value
CREATE INDEX IF NOT EXISTS idx_social_youtube_sentiment
  ON social_media_mentions (sentiment, posted_at DESC)
  WHERE platform = 'youtube';

-- Display created indexes
\echo 'YouTube indexes created successfully:'
\echo '  ✓ idx_social_youtube_video_id - JSONB video_id lookup'
\echo '  ✓ idx_social_sentiment_details_gin - General JSONB queries'
\echo '  ✓ idx_social_youtube_posted - Posted date sorting'
\echo '  ✓ idx_social_youtube_constituency - Constituency filtering'
\echo '  ✓ idx_social_youtube_sentiment - Sentiment filtering'
\echo ''
\echo 'Run VACUUM ANALYZE on social_media_mentions to update statistics.'
\echo 'Command: VACUUM ANALYZE social_media_mentions;'
