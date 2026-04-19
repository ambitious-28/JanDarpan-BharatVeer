-- Migration: Voting / Poll Subsystem (v1)
-- Created: 2026-04-18
-- Description: Standalone voting subsystem for admin/moderator/voter flows

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =========================================================
-- AUTH + ACTOR TABLES
-- =========================================================

CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS moderators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  full_name TEXT,
  designation TEXT,
  ministry TEXT,
  status TEXT NOT NULL CHECK (status IN ('invited', 'active', 'revoked')) DEFAULT 'invited',
  invited_by UUID REFERENCES admin_users(id),
  invite_token_hash TEXT,
  invite_expires_at TIMESTAMPTZ,
  revoke_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS moderator_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  ministry TEXT,
  notes TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  reviewed_by UUID REFERENCES admin_users(id),
  review_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS voters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aadhaar_hash TEXT UNIQUE NOT NULL,
  age_range TEXT NOT NULL CHECK (age_range IN ('18-25', '26-35', '36-50', '51-65', '65+')),
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  constituency_id INT REFERENCES constituencies(id),
  registration_source TEXT NOT NULL CHECK (registration_source IN ('seeded', 'self')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS mock_uidai_registry (
  aadhaar_hash TEXT PRIMARY KEY,
  age_range TEXT NOT NULL CHECK (age_range IN ('18-25', '26-35', '36-50', '51-65', '65+')),
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  constituency_id INT REFERENCES constituencies(id)
);

CREATE TABLE IF NOT EXISTS otp_challenges (
  aadhaar_hash TEXT PRIMARY KEY,
  otp_code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INT NOT NULL DEFAULT 0
);

-- =========================================================
-- POLLING TABLES
-- =========================================================

CREATE TABLE IF NOT EXISTS polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moderator_id UUID NOT NULL REFERENCES moderators(id),
  title TEXT NOT NULL,
  description TEXT,
  question_type TEXT NOT NULL CHECK (question_type IN ('yes_no', 'single_mcq', 'multi_mcq', 'rating')),
  options JSONB,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('all_delhi', 'constituencies', 'all_india')),
  scope_constituency_ids INT[],
  results_visibility TEXT NOT NULL CHECK (results_visibility IN ('live', 'after_vote', 'after_close')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'active', 'closed', 'removed')) DEFAULT 'scheduled',
  removed_reason TEXT,
  removed_by UUID REFERENCES admin_users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT polls_time_window CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id),
  voter_id UUID NOT NULL REFERENCES voters(id),
  choice JSONB NOT NULL,
  receipt_hash TEXT NOT NULL,
  cast_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(poll_id, voter_id)
);

CREATE TABLE IF NOT EXISTS vote_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id),
  voter_id UUID NOT NULL REFERENCES voters(id),
  action TEXT NOT NULL CHECK (action IN ('cast', 'changed')),
  previous_choice JSONB,
  new_choice JSONB NOT NULL,
  receipt_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('admin', 'moderator')),
  action TEXT NOT NULL,
  target_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- INDEXES
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_moderators_status ON moderators(status);
CREATE INDEX IF NOT EXISTS idx_mod_apps_status ON moderator_applications(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voters_constituency ON voters(constituency_id);
CREATE INDEX IF NOT EXISTS idx_otp_expires_at ON otp_challenges(expires_at);
CREATE INDEX IF NOT EXISTS idx_polls_status_ends ON polls(status, ends_at);
CREATE INDEX IF NOT EXISTS idx_polls_scope_type ON polls(scope_type);
CREATE INDEX IF NOT EXISTS idx_polls_moderator ON polls(moderator_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_votes_poll ON votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_votes_voter ON votes(voter_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_votes_receipt_hash ON votes(receipt_hash);
CREATE INDEX IF NOT EXISTS idx_vote_audit_poll ON vote_audit_log(poll_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vote_audit_receipt_hash ON vote_audit_log(receipt_hash);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created_at ON admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_actor ON admin_audit_log(actor_id, actor_role, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_action ON admin_audit_log(action, created_at DESC);

-- =========================================================
-- RESULTS VIEW (computed on read)
-- =========================================================

CREATE OR REPLACE VIEW poll_results_view AS
SELECT
  v.poll_id,
  v.choice::text AS choice_key,
  COUNT(*)::INT AS vote_count
FROM votes v
JOIN polls p ON p.id = v.poll_id
WHERE p.status <> 'removed'
GROUP BY v.poll_id, v.choice::text;

