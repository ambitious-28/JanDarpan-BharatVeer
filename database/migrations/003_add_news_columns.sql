-- Add columns for better deduplication and tracking to news_articles table
-- Migration: 003_add_news_columns
-- Created: 2026-03-25

-- Add new columns
ALTER TABLE news_articles
ADD COLUMN IF NOT EXISTS guid VARCHAR(500) UNIQUE NULL,
ADD COLUMN IF NOT EXISTS content_hash VARCHAR(64),
ADD COLUMN IF NOT EXISTS feed_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS fetch_count INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS last_fetched_at TIMESTAMP;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_news_guid
  ON news_articles(guid) WHERE guid IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_news_content_hash
  ON news_articles(content_hash, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_news_feed_id
  ON news_articles(feed_id, published_at DESC);

-- Create full-text search index
CREATE INDEX IF NOT EXISTS idx_news_fulltext
  ON news_articles USING GIN(
    to_tsvector('english', title || ' ' || COALESCE(content, '') || ' ' || COALESCE(excerpt, ''))
  );

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Migration 003_add_news_columns completed successfully';
END $$;
