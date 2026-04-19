export type PollQuestionType = 'yes_no' | 'single_mcq' | 'multi_mcq' | 'rating';
export type PollScopeType = 'all_delhi' | 'constituencies' | 'all_india';
export type PollVisibility = 'live' | 'after_vote' | 'after_close';
export type PollStatus = 'scheduled' | 'active' | 'closed' | 'removed';
export type Gender = 'male' | 'female' | 'other';
export type AgeRange = '18-25' | '26-35' | '36-50' | '51-65' | '65+';

export interface PollOption {
  id: string;
  text: string;
}

export type PollOptions = PollOption[] | { min: number; max: number; labels?: Record<string, string> } | null;

export type VoteChoice =
  | { selected: 'yes' | 'no' }
  | { selected: string }
  | { selected: string[] }
  | { rating: number };

export interface Poll {
  id: string;
  moderator_id: string;
  moderator_name?: string | null;
  title: string;
  description?: string | null;
  question_type: PollQuestionType;
  options: PollOptions;
  scope_type: PollScopeType;
  scope_constituency_ids?: number[] | null;
  results_visibility: PollVisibility;
  starts_at: string;
  ends_at: string;
  status: PollStatus;
  computed_status?: PollStatus;
  created_at: string;
  has_voted?: boolean;
  myVote?: VoteRecord | null;
  canShowResults?: boolean;
  results?: PollResults | null;
  vote_count?: number;
  removed_reason?: string | null;
}

export interface VoteRecord {
  id: string;
  poll_id: string;
  voter_id?: string;
  choice: VoteChoice;
  receipt_hash: string;
  cast_at: string;
  updated_at: string;
}

export interface PollResults {
  totalVotes: number;
  counts: Array<{ key: string; count: number }>;
  demographics: Array<{
    age_range: AgeRange;
    gender: Gender;
    constituency_id: number | null;
    choice_key: string;
    count: number;
  }>;
}

export interface VoterProfile {
  id: string;
  aadhaar_hash: string;
  age_range: AgeRange;
  gender: Gender;
  constituency_id: number | null;
  registration_source: 'seeded' | 'self';
}

export interface VoteListItem {
  id: string;
  poll_id: string;
  choice: VoteChoice;
  receipt_hash: string;
  cast_at: string;
  updated_at: string;
  poll_title: string;
  poll_description?: string | null;
  poll_status: PollStatus;
  poll_computed_status: PollStatus;
  question_type: PollQuestionType;
  options: PollOptions;
  removed_reason?: string | null;
  starts_at: string;
  ends_at: string;
  results_visibility: PollVisibility;
  vote_changed: boolean;
}

export interface VoteHistoryItem {
  id: string;
  poll_id: string;
  voter_id: string;
  action: 'cast' | 'changed';
  previous_choice: VoteChoice | null;
  new_choice: VoteChoice;
  receipt_hash: string;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string;
  actor_role: 'admin' | 'moderator';
  action: string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}
