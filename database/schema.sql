-- AI Sentiment Intelligence Platform - Database Schema
-- PostgreSQL Schema for Neon Database

-- ============================================
-- CORE GEOGRAPHIC ENTITIES
-- ============================================

-- Constituencies (70 Delhi Assembly seats)
CREATE TABLE IF NOT EXISTS constituencies (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  district VARCHAR(255) NOT NULL,
  state VARCHAR(100) DEFAULT 'Delhi',
  mla_name VARCHAR(255),
  party VARCHAR(50), -- BJP, AAP, INC, Others
  reserved BOOLEAN DEFAULT FALSE,
  total_voters INTEGER,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  boundary_geojson JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Polling Booths (200+ booths)
CREATE TABLE IF NOT EXISTS booths (
  id SERIAL PRIMARY KEY,
  booth_number VARCHAR(50) NOT NULL,
  constituency_id INTEGER REFERENCES constituencies(id) ON DELETE CASCADE,
  name VARCHAR(255),
  address TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  total_voters INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(booth_number, constituency_id)
);

-- ============================================
-- SENTIMENT DATA
-- ============================================

-- Sentiment Reports (aggregated scores)
CREATE TABLE IF NOT EXISTS sentiment_reports (
  id SERIAL PRIMARY KEY,
  constituency_id INTEGER REFERENCES constituencies(id),
  booth_id INTEGER REFERENCES booths(id) NULL,

  -- Sentiment metrics
  sentiment_score INTEGER CHECK (sentiment_score BETWEEN 0 AND 900),
  positive_pct DECIMAL(5, 2) CHECK (positive_pct >= 0 AND positive_pct <= 100),
  neutral_pct DECIMAL(5, 2) CHECK (neutral_pct >= 0 AND neutral_pct <= 100),
  negative_pct DECIMAL(5, 2) CHECK (negative_pct >= 0 AND negative_pct <= 100),

  -- Metadata
  data_points_count INTEGER DEFAULT 0,
  source_breakdown JSONB,
  confidence_score DECIMAL(5, 2),

  time_period VARCHAR(50) DEFAULT '24h',
  recorded_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT check_percentages CHECK (
    positive_pct + neutral_pct + negative_pct = 100
  )
);

-- ============================================
-- SOCIAL MEDIA MONITORING
-- ============================================

-- Social Media Mentions (raw data)
CREATE TABLE IF NOT EXISTS social_media_mentions (
  id SERIAL PRIMARY KEY,

  -- Platform identification
  platform VARCHAR(50) NOT NULL,
  post_id VARCHAR(500) UNIQUE NOT NULL,
  post_url TEXT,

  -- Content
  content TEXT NOT NULL,
  author_handle VARCHAR(255),
  author_name VARCHAR(255),
  author_followers INTEGER,

  -- Engagement metrics
  likes_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  engagement_score INTEGER GENERATED ALWAYS AS (
    likes_count + (shares_count * 2) + comments_count
  ) STORED,

  -- Sentiment analysis
  sentiment VARCHAR(20) CHECK (sentiment IN ('positive', 'neutral', 'negative')),
  sentiment_confidence DECIMAL(5, 2),
  sentiment_details JSONB,

  -- Location tagging
  constituency_id INTEGER REFERENCES constituencies(id) NULL,
  booth_id INTEGER REFERENCES booths(id) NULL,
  mentions_politician VARCHAR(255),
  mentions_party VARCHAR(50),

  -- Topics/Keywords
  topics TEXT[],
  keywords TEXT[],
  hashtags TEXT[],

  -- Timestamps
  posted_at TIMESTAMP NOT NULL,
  fetched_at TIMESTAMP DEFAULT NOW(),
  analyzed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- NEWS MONITORING
-- ============================================

-- News Articles
CREATE TABLE IF NOT EXISTS news_articles (
  id SERIAL PRIMARY KEY,

  -- Article identification
  article_url TEXT UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  content TEXT,
  excerpt TEXT,

  -- Source information
  source_name VARCHAR(255) NOT NULL,
  source_type VARCHAR(50),
  author VARCHAR(255),

  -- Sentiment analysis
  sentiment VARCHAR(20) CHECK (sentiment IN ('positive', 'neutral', 'negative')),
  sentiment_confidence DECIMAL(5, 2),
  sentiment_details JSONB,

  -- Location and topic tagging
  constituency_id INTEGER REFERENCES constituencies(id) NULL,
  topics TEXT[],
  keywords TEXT[],
  entities JSONB,

  -- Metadata
  published_at TIMESTAMP NOT NULL,
  fetched_at TIMESTAMP DEFAULT NOW(),
  analyzed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- CIVIC FEEDBACK
-- ============================================

-- Civic Reports (from field workers and citizens)
CREATE TABLE IF NOT EXISTS civic_reports (
  id SERIAL PRIMARY KEY,

  -- Location
  constituency_id INTEGER REFERENCES constituencies(id) NOT NULL,
  booth_id INTEGER REFERENCES booths(id) NULL,
  location_name VARCHAR(255),
  address TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),

  -- Issue details
  category VARCHAR(100) NOT NULL,
  severity VARCHAR(20) CHECK (severity IN ('low', 'medium', 'high')),
  title VARCHAR(255),
  description TEXT NOT NULL,

  -- Reporter information
  reporter_name VARCHAR(255),
  reporter_phone VARCHAR(20),
  reporter_email VARCHAR(255),
  user_id INTEGER NULL, -- Foreign key to users table (will add constraint after users table is created)

  -- Status tracking
  status VARCHAR(50) DEFAULT 'open',
  priority INTEGER DEFAULT 3,
  assigned_to VARCHAR(255),

  -- Evidence
  photo_urls TEXT[],
  video_urls TEXT[],

  -- Sentiment (auto-tagged)
  sentiment VARCHAR(20),

  -- Timestamps
  reported_at TIMESTAMP DEFAULT NOW(),
  acknowledged_at TIMESTAMP,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- POLITICAL EVENTS
-- ============================================

-- Political Events (rallies, speeches, policies)
CREATE TABLE IF NOT EXISTS political_events (
  id SERIAL PRIMARY KEY,

  -- Event details
  title VARCHAR(500) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  description TEXT,

  -- Location
  constituency_id INTEGER REFERENCES constituencies(id) NULL,
  location VARCHAR(255),
  venue VARCHAR(255),

  -- Organizer
  organized_by VARCHAR(255),
  key_speakers TEXT[],

  -- Expected impact
  expected_attendance INTEGER,
  actual_attendance INTEGER,
  media_coverage_level VARCHAR(20),

  -- Timestamps
  event_date TIMESTAMP NOT NULL,
  start_time TIME,
  end_time TIME,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Event Sentiment Impact Analysis
CREATE TABLE IF NOT EXISTS event_sentiment_impact (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES political_events(id) ON DELETE CASCADE,

  -- Before/After sentiment
  before_score INTEGER CHECK (before_score BETWEEN 0 AND 900),
  after_score INTEGER CHECK (after_score BETWEEN 0 AND 900),
  score_change INTEGER,

  -- Percentage breakdown
  before_positive_pct DECIMAL(5, 2),
  before_neutral_pct DECIMAL(5, 2),
  before_negative_pct DECIMAL(5, 2),
  after_positive_pct DECIMAL(5, 2),
  after_neutral_pct DECIMAL(5, 2),
  after_negative_pct DECIMAL(5, 2),

  -- Volume surge metrics
  volume_surge JSONB,

  -- Timeline data
  timeline_data JSONB,

  -- Analysis
  sentiment_drivers JSONB,
  public_reactions JSONB,
  ai_recommendations JSONB,

  analyzed_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- USER MANAGEMENT
-- ============================================

-- Users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,

  -- Profile
  full_name VARCHAR(255),
  phone VARCHAR(20),
  role VARCHAR(50) DEFAULT 'viewer',

  -- Permissions
  can_submit_reports BOOLEAN DEFAULT FALSE,
  can_view_analytics BOOLEAN DEFAULT TRUE,
  assigned_constituencies INTEGER[],

  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  email_verified BOOLEAN DEFAULT FALSE,

  -- Timestamps
  last_login_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Sessions (JWT token storage)
CREATE TABLE IF NOT EXISTS user_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(500) UNIQUE NOT NULL,
  refresh_token VARCHAR(500) UNIQUE,
  ip_address VARCHAR(50),
  user_agent TEXT,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- AI INSIGHTS
-- ============================================

-- AI Insights (generated by LLM analysis)
CREATE TABLE IF NOT EXISTS ai_insights (
  id SERIAL PRIMARY KEY,

  -- Scope
  insight_type VARCHAR(100) NOT NULL,
  scope_level VARCHAR(50),
  constituency_id INTEGER REFERENCES constituencies(id) NULL,

  -- Content
  title VARCHAR(500) NOT NULL,
  summary TEXT NOT NULL,
  details JSONB,

  -- Metadata
  severity VARCHAR(20) CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  confidence_score DECIMAL(5, 2) CHECK (confidence_score >= 0 AND confidence_score <= 100),
  priority INTEGER DEFAULT 3,

  -- Action items
  recommended_actions JSONB,

  -- Data sources
  based_on_data JSONB,

  -- Status
  status VARCHAR(50) DEFAULT 'active',
  dismissed_by INTEGER REFERENCES users(id) NULL,

  -- Timestamps
  generated_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Sentiment Reports Indexes
CREATE INDEX IF NOT EXISTS idx_sentiment_constituency_time
  ON sentiment_reports(constituency_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_sentiment_booth_time
  ON sentiment_reports(booth_id, recorded_at DESC)
  WHERE booth_id IS NOT NULL;

-- Social Media Mentions Indexes
CREATE INDEX IF NOT EXISTS idx_social_platform_posted
  ON social_media_mentions(platform, posted_at DESC);

CREATE INDEX IF NOT EXISTS idx_social_constituency
  ON social_media_mentions(constituency_id, posted_at DESC)
  WHERE constituency_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_social_sentiment
  ON social_media_mentions(sentiment, posted_at DESC);

CREATE INDEX IF NOT EXISTS idx_social_engagement
  ON social_media_mentions(engagement_score DESC, posted_at DESC);

CREATE INDEX IF NOT EXISTS idx_social_content_search
  ON social_media_mentions USING GIN(to_tsvector('english', content));

-- News Articles Indexes
CREATE INDEX IF NOT EXISTS idx_news_published
  ON news_articles(published_at DESC);

CREATE INDEX IF NOT EXISTS idx_news_source
  ON news_articles(source_name, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_news_constituency
  ON news_articles(constituency_id, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_news_sentiment
  ON news_articles(sentiment, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_news_search
  ON news_articles USING GIN(to_tsvector('english', title || ' ' || COALESCE(content, '')));

-- Civic Reports Indexes
CREATE INDEX IF NOT EXISTS idx_civic_constituency
  ON civic_reports(constituency_id, reported_at DESC);

CREATE INDEX IF NOT EXISTS idx_civic_category
  ON civic_reports(category, severity, status);

CREATE INDEX IF NOT EXISTS idx_civic_status
  ON civic_reports(status, priority, reported_at DESC);

-- Political Events Indexes
CREATE INDEX IF NOT EXISTS idx_events_date
  ON political_events(event_date DESC);

CREATE INDEX IF NOT EXISTS idx_events_type
  ON political_events(event_type, event_date DESC);

-- User Sessions Indexes
CREATE INDEX IF NOT EXISTS idx_sessions_user
  ON user_sessions(user_id, expires_at DESC);

-- Index on active tokens (removed WHERE clause as NOW() is not immutable)
CREATE INDEX IF NOT EXISTS idx_sessions_token
  ON user_sessions(token, expires_at);

-- AI Insights Indexes
CREATE INDEX IF NOT EXISTS idx_insights_constituency
  ON ai_insights(constituency_id, generated_at DESC);

CREATE INDEX IF NOT EXISTS idx_insights_type
  ON ai_insights(insight_type, severity, status);
