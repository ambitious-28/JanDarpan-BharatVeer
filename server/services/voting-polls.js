import { pool } from '../api-server.js';

function asArray(value) {
  if (!Array.isArray(value)) return [];
  return value;
}

export function computePollStatus(poll) {
  if (!poll) return 'scheduled';
  if (poll.status === 'removed') return 'removed';
  const now = Date.now();
  const starts = new Date(poll.starts_at).getTime();
  const ends = new Date(poll.ends_at).getTime();
  if (now < starts) return 'scheduled';
  if (now >= ends) return 'closed';
  return 'active';
}

export function canVoteInScope(poll, constituencyId) {
  if (!poll) return false;
  if (poll.scope_type === 'all_india' || poll.scope_type === 'all_delhi') return true;
  if (poll.scope_type === 'constituencies') {
    if (!constituencyId) return false;
    return asArray(poll.scope_constituency_ids).includes(constituencyId);
  }
  return false;
}

export function validateChoiceAgainstPoll(poll, choice) {
  if (!choice || typeof choice !== 'object') {
    return { ok: false, message: 'choice payload required' };
  }

  if (poll.question_type === 'yes_no') {
    const v = choice.selected;
    if (v !== 'yes' && v !== 'no') {
      return { ok: false, message: 'yes_no requires selected=yes|no' };
    }
    return { ok: true };
  }

  if (poll.question_type === 'single_mcq') {
    const options = asArray(poll.options);
    const ids = new Set(options.map((opt) => opt.id));
    if (!choice.selected || !ids.has(choice.selected)) {
      return { ok: false, message: 'single_mcq requires valid selected option id' };
    }
    return { ok: true };
  }

  if (poll.question_type === 'multi_mcq') {
    const options = asArray(poll.options);
    const ids = new Set(options.map((opt) => opt.id));
    const selected = asArray(choice.selected);
    if (selected.length === 0) {
      return { ok: false, message: 'multi_mcq requires at least one selected option' };
    }
    const uniqueSelected = new Set(selected);
    if (uniqueSelected.size !== selected.length) {
      return { ok: false, message: 'multi_mcq selected options must be unique' };
    }
    for (const id of selected) {
      if (!ids.has(id)) return { ok: false, message: 'multi_mcq contains invalid option id' };
    }
    return { ok: true };
  }

  if (poll.question_type === 'rating') {
    const min = Number(poll.options?.min);
    const max = Number(poll.options?.max);
    const rating = Number(choice.rating);
    if (!Number.isInteger(rating) || rating < min || rating > max) {
      return { ok: false, message: `rating must be integer between ${min} and ${max}` };
    }
    return { ok: true };
  }

  return { ok: false, message: 'Unsupported question_type' };
}

async function getVoteCounts(pollId) {
  const result = await pool.query(
    `SELECT choice::text as key, COUNT(*)::int as count
     FROM votes
     WHERE poll_id = $1
     GROUP BY choice::text`,
    [pollId],
  );
  return result.rows;
}

async function getDemographicRows(pollId) {
  const result = await pool.query(
    `SELECT
        v.age_range,
        v.gender,
        v.constituency_id,
        votes.choice::text as choice_key,
        COUNT(*)::int as count
     FROM votes
     JOIN voters v ON v.id = votes.voter_id
     WHERE votes.poll_id = $1
     GROUP BY v.age_range, v.gender, v.constituency_id, votes.choice::text`,
    [pollId],
  );
  return result.rows;
}

export async function getPollResultPayload(pollId) {
  const [counts, demographics, totals] = await Promise.all([
    getVoteCounts(pollId),
    getDemographicRows(pollId),
    pool.query(`SELECT COUNT(*)::int as total FROM votes WHERE poll_id = $1`, [pollId]),
  ]);

  return {
    totalVotes: totals.rows[0]?.total || 0,
    counts,
    demographics,
  };
}

export function shouldShowResults({ poll, hasVoted, role }) {
  if (!poll) return false;
  const status = computePollStatus(poll);
  if (poll.results_visibility === 'live') return true;
  if (poll.results_visibility === 'after_close') return status === 'closed';
  if (poll.results_visibility === 'after_vote') return Boolean(hasVoted || role === 'moderator' || role === 'admin');
  return false;
}

