import express from 'express';
import { pool } from '../api-server.js';
import {
  aadhaarSchema,
  completeProfileSchema,
  otpVerifySchema,
  voteChoiceSchema,
} from '../voting/schemas/index.js';
import { fail, ok, parseWithSchema } from '../voting/utils.js';
import {
  hashAadhaar,
  isValidAadhaar,
  normalizeAadhaar,
} from '../services/aadhaar-mock.js';
import {
  clearSessionCookie,
  setSessionCookie,
  signTempProfileToken,
  signVoterToken,
  verifyTempProfileToken,
} from '../services/auth-tokens.js';
import {
  canVoteInScope,
  computePollStatus,
  getPollResultPayload,
  shouldShowResults,
  validateChoiceAgainstPoll,
} from '../services/voting-polls.js';
import { generateReceiptHash } from '../services/voting-receipts.js';
import {
  enforceOtpHashRate,
  otpIpLimiter,
  voteLimiter,
} from '../middleware/voting-rate-limit.js';
import { getOptionalVoter, requireVoter } from '../middleware/voting-auth.js';

const router = express.Router();

const OTP_TTL_MINUTES = 5;

function parseInteger(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function shapePollRow(pollRow, hasVoted = false) {
  return {
    ...pollRow,
    computed_status: computePollStatus(pollRow),
    has_voted: hasVoted,
  };
}

async function fetchPollById(pollId) {
  const result = await pool.query(
    `SELECT p.*, m.full_name AS moderator_name
     FROM polls p
     LEFT JOIN moderators m ON m.id = p.moderator_id
     WHERE p.id = $1`,
    [pollId],
  );
  return result.rows[0] || null;
}

function getOtpValue() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function withOtpExpiry() {
  const expires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
  return expires.toISOString();
}

router.post('/auth/request-otp', otpIpLimiter, async (req, res) => {
  const parsed = parseWithSchema(aadhaarSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const aadhaar = normalizeAadhaar(parsed.data.aadhaar);
  if (!isValidAadhaar(aadhaar)) {
    return fail(res, 'INVALID_AADHAAR', 'Aadhaar must be a valid 12-digit number', 400);
  }

  const aadhaarHash = hashAadhaar(aadhaar);
  if (!enforceOtpHashRate(aadhaarHash)) {
    return fail(res, 'RATE_LIMITED', 'Too many OTP requests for this Aadhaar in 15 minutes', 429);
  }

  const otpCode = getOtpValue();
  const expiresAt = withOtpExpiry();

  await pool.query(
    `INSERT INTO otp_challenges (aadhaar_hash, otp_code, expires_at, attempts)
     VALUES ($1, $2, $3, 0)
     ON CONFLICT (aadhaar_hash)
     DO UPDATE SET otp_code = EXCLUDED.otp_code, expires_at = EXCLUDED.expires_at, attempts = 0`,
    [aadhaarHash, otpCode, expiresAt],
  );

  console.log(`[voting][otp] aadhaarHash=${aadhaarHash} otp=${otpCode} expiresAt=${expiresAt}`);

  const data = { ok: true };
  if (process.env.MOCK_AADHAAR_DEMO_MODE === 'true') {
    data.demoOtp = otpCode;
  }

  return ok(res, data);
});

router.post('/auth/verify-otp', async (req, res) => {
  const parsed = parseWithSchema(otpVerifySchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const aadhaar = normalizeAadhaar(parsed.data.aadhaar);
  const otp = parsed.data.otp;
  if (!isValidAadhaar(aadhaar)) {
    return fail(res, 'INVALID_AADHAAR', 'Aadhaar must be a valid 12-digit number', 400);
  }

  const aadhaarHash = hashAadhaar(aadhaar);
  const challengeResult = await pool.query(
    'SELECT aadhaar_hash, otp_code, expires_at, attempts FROM otp_challenges WHERE aadhaar_hash = $1',
    [aadhaarHash],
  );

  if (!challengeResult.rows.length) {
    return fail(res, 'OTP_EXPIRED', 'OTP challenge is missing or expired', 400);
  }

  const challenge = challengeResult.rows[0];
  if (new Date(challenge.expires_at).getTime() <= Date.now()) {
    await pool.query('DELETE FROM otp_challenges WHERE aadhaar_hash = $1', [aadhaarHash]);
    return fail(res, 'OTP_EXPIRED', 'OTP has expired. Request a new OTP.', 400);
  }

  if (challenge.attempts >= 3) {
    await pool.query('DELETE FROM otp_challenges WHERE aadhaar_hash = $1', [aadhaarHash]);
    return fail(res, 'OTP_LOCKED', 'OTP attempts exceeded. Request a new OTP.', 400);
  }

  if (challenge.otp_code !== otp) {
    const nextAttempts = challenge.attempts + 1;
    if (nextAttempts >= 3) {
      await pool.query('DELETE FROM otp_challenges WHERE aadhaar_hash = $1', [aadhaarHash]);
      return fail(res, 'OTP_LOCKED', 'OTP attempts exceeded. Request a new OTP.', 400);
    }

    await pool.query('UPDATE otp_challenges SET attempts = $2 WHERE aadhaar_hash = $1', [
      aadhaarHash,
      nextAttempts,
    ]);
    return fail(res, 'OTP_MISMATCH', 'OTP does not match', 400);
  }

  await pool.query('DELETE FROM otp_challenges WHERE aadhaar_hash = $1', [aadhaarHash]);

  const existingVoterResult = await pool.query(
    `SELECT id, aadhaar_hash FROM voters WHERE aadhaar_hash = $1`,
    [aadhaarHash],
  );

  if (existingVoterResult.rows.length) {
    const voter = existingVoterResult.rows[0];
    await pool.query('UPDATE voters SET last_login_at = now() WHERE id = $1', [voter.id]);
    const token = signVoterToken(voter.id, voter.aadhaar_hash);
    setSessionCookie(res, 'voter', token);
    return ok(res, { ok: true, needsProfile: false });
  }

  const registryResult = await pool.query(
    `SELECT aadhaar_hash, age_range, gender, constituency_id
     FROM mock_uidai_registry
     WHERE aadhaar_hash = $1`,
    [aadhaarHash],
  );

  if (registryResult.rows.length) {
    const reg = registryResult.rows[0];
    const upsertVoter = await pool.query(
      `INSERT INTO voters (aadhaar_hash, age_range, gender, constituency_id, registration_source, last_login_at)
       VALUES ($1, $2, $3, $4, 'seeded', now())
       ON CONFLICT (aadhaar_hash)
       DO UPDATE SET last_login_at = now()
       RETURNING id, aadhaar_hash`,
      [reg.aadhaar_hash, reg.age_range, reg.gender, reg.constituency_id],
    );

    const voter = upsertVoter.rows[0];
    const token = signVoterToken(voter.id, voter.aadhaar_hash);
    setSessionCookie(res, 'voter', token);
    return ok(res, { ok: true, needsProfile: false });
  }

  const tempToken = signTempProfileToken(aadhaarHash);
  return ok(res, { ok: true, needsProfile: true, tempToken });
});

router.post('/auth/complete-profile', async (req, res) => {
  const parsed = parseWithSchema(completeProfileSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  let decoded;
  try {
    decoded = verifyTempProfileToken(parsed.data.tempToken);
  } catch {
    return fail(res, 'UNAUTHORIZED', 'Temp token is invalid or expired', 401);
  }

  const aadhaarHash = decoded.aadhaarHash;
  const constituencyId = parsed.data.constituency_id ?? null;
  const inserted = await pool.query(
    `INSERT INTO voters (aadhaar_hash, age_range, gender, constituency_id, registration_source, last_login_at)
     VALUES ($1, $2, $3, $4, 'self', now())
     ON CONFLICT (aadhaar_hash)
     DO UPDATE SET
       age_range = EXCLUDED.age_range,
       gender = EXCLUDED.gender,
       constituency_id = EXCLUDED.constituency_id,
       registration_source = 'self',
       last_login_at = now()
     RETURNING id, aadhaar_hash`,
    [aadhaarHash, parsed.data.age_range, parsed.data.gender, constituencyId],
  );

  const voter = inserted.rows[0];
  const token = signVoterToken(voter.id, voter.aadhaar_hash);
  setSessionCookie(res, 'voter', token);
  return ok(res, { ok: true });
});

router.post('/auth/logout', (req, res) => {
  clearSessionCookie(res, 'voter');
  return ok(res, { ok: true });
});

router.get('/polls', async (req, res) => {
  const voter = await getOptionalVoter(req);
  const statusQuery = String(req.query.status || '').trim();
  const scopeQuery = String(req.query.scope || '').trim();
  const constituencyIdFromQuery = req.query.constituency_id
    ? parseInteger(req.query.constituency_id, null)
    : null;

  const params = [];
  const where = [`p.status <> 'removed'`];

  if (scopeQuery) {
    params.push(scopeQuery);
    where.push(`p.scope_type = $${params.length}`);
  }

  if (statusQuery) {
    const statuses = statusQuery
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (statuses.length) {
      params.push(statuses);
      where.push(`p.status = ANY($${params.length})`);
    }
  }

  if (voter) {
    const voterConstituency = voter.constituency_id ?? constituencyIdFromQuery;
    if (voterConstituency) {
      params.push(voterConstituency);
      where.push(
        `(p.scope_type IN ('all_delhi', 'all_india') OR (p.scope_type = 'constituencies' AND $${params.length} = ANY(p.scope_constituency_ids)))`,
      );
    } else {
      where.push(`p.scope_type IN ('all_delhi', 'all_india')`);
    }
  }

  const query = `
    SELECT p.*, m.full_name AS moderator_name
    FROM polls p
    LEFT JOIN moderators m ON m.id = p.moderator_id
    WHERE ${where.join(' AND ')}
    ORDER BY p.starts_at DESC
    LIMIT 200
  `;

  const rowsResult = await pool.query(query, params);
  const polls = rowsResult.rows;

  let votedPollSet = new Set();
  if (voter && polls.length) {
    const voteRows = await pool.query(
      `SELECT poll_id FROM votes WHERE voter_id = $1 AND poll_id = ANY($2::uuid[])`,
      [voter.id, polls.map((p) => p.id)],
    );
    votedPollSet = new Set(voteRows.rows.map((r) => r.poll_id));
  }

  return ok(
    res,
    polls.map((poll) => shapePollRow(poll, votedPollSet.has(poll.id))),
  );
});

router.get('/polls/:id', async (req, res) => {
  const poll = await fetchPollById(req.params.id);
  if (!poll || poll.status === 'removed') {
    return fail(res, 'VALIDATION_ERROR', 'Poll not found', 404);
  }

  const voter = await getOptionalVoter(req);
  let existingVote = null;
  let hasVoted = false;

  if (voter) {
    const voteResult = await pool.query(
      `SELECT id, poll_id, voter_id, choice, receipt_hash, cast_at, updated_at
       FROM votes
       WHERE poll_id = $1 AND voter_id = $2`,
      [poll.id, voter.id],
    );
    existingVote = voteResult.rows[0] || null;
    hasVoted = Boolean(existingVote);
  }

  const role = voter ? 'voter' : 'public';
  const canShow = shouldShowResults({ poll, hasVoted, role });
  const resultPayload = canShow ? await getPollResultPayload(poll.id) : null;

  return ok(res, {
    ...shapePollRow(poll, hasVoted),
    myVote: existingVote,
    canShowResults: canShow,
    results: resultPayload,
  });
});

async function handleVoteMutation(req, res, action) {
  const voter = req.voter;
  const parsed = parseWithSchema(voteChoiceSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const poll = await fetchPollById(req.params.id);
  if (!poll || poll.status === 'removed') {
    return fail(res, 'VALIDATION_ERROR', 'Poll not found', 404);
  }

  const runtimeStatus = computePollStatus(poll);
  if (runtimeStatus === 'scheduled') {
    return fail(res, 'POLL_NOT_STARTED', 'Poll has not started yet', 400);
  }
  if (runtimeStatus === 'closed') {
    return fail(res, 'POLL_CLOSED', 'Poll is closed', 400);
  }
  if (!canVoteInScope(poll, voter.constituency_id)) {
    return fail(res, 'POLL_NOT_IN_SCOPE', 'Poll is not in voter scope', 403);
  }

  const choiceValidation = validateChoiceAgainstPoll(poll, parsed.data.choice);
  if (!choiceValidation.ok) {
    return fail(res, 'VALIDATION_ERROR', choiceValidation.message, 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existingResult = await client.query(
      `SELECT id, choice, cast_at
       FROM votes
       WHERE poll_id = $1 AND voter_id = $2
       FOR UPDATE`,
      [poll.id, voter.id],
    );
    const existingVote = existingResult.rows[0] || null;

    if (action === 'cast' && existingVote) {
      await client.query('ROLLBACK');
      return fail(res, 'VALIDATION_ERROR', 'Vote already exists. Use change vote endpoint.', 409);
    }
    if (action === 'change' && !existingVote) {
      await client.query('ROLLBACK');
      return fail(res, 'VALIDATION_ERROR', 'No existing vote to change', 404);
    }

    const eventTimeIso = new Date().toISOString();
    const receiptHash = generateReceiptHash({
      voterId: voter.id,
      pollId: poll.id,
      choice: parsed.data.choice,
      eventTimeIso,
    });

    if (action === 'cast') {
      await client.query(
        `INSERT INTO votes (poll_id, voter_id, choice, receipt_hash, cast_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $5)`,
        [poll.id, voter.id, parsed.data.choice, receiptHash, eventTimeIso],
      );
      await client.query(
        `INSERT INTO vote_audit_log (poll_id, voter_id, action, previous_choice, new_choice, receipt_hash)
         VALUES ($1, $2, 'cast', NULL, $3, $4)`,
        [poll.id, voter.id, parsed.data.choice, receiptHash],
      );
    } else {
      await client.query(
        `UPDATE votes
         SET choice = $3, receipt_hash = $4, updated_at = $5
         WHERE poll_id = $1 AND voter_id = $2`,
        [poll.id, voter.id, parsed.data.choice, receiptHash, eventTimeIso],
      );
      await client.query(
        `INSERT INTO vote_audit_log (poll_id, voter_id, action, previous_choice, new_choice, receipt_hash)
         VALUES ($1, $2, 'changed', $3, $4, $5)`,
        [poll.id, voter.id, existingVote.choice, parsed.data.choice, receiptHash],
      );
    }

    await client.query('COMMIT');
    return ok(res, { ok: true, receiptHash });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[voting] vote mutation failed:', error);
    return fail(res, 'INTERNAL_ERROR', 'Could not persist vote', 500);
  } finally {
    client.release();
  }
}

router.post('/polls/:id/vote', requireVoter, voteLimiter, async (req, res) =>
  handleVoteMutation(req, res, 'cast'),
);

router.put('/polls/:id/vote', requireVoter, voteLimiter, async (req, res) =>
  handleVoteMutation(req, res, 'change'),
);

router.get('/me/votes', requireVoter, async (req, res) => {
  const result = await pool.query(
    `SELECT
        v.id,
        v.poll_id,
        v.choice,
        v.receipt_hash,
        v.cast_at,
        v.updated_at,
        p.title AS poll_title,
        p.description AS poll_description,
        p.status AS poll_status,
        p.question_type,
        p.options,
        p.removed_reason,
        p.starts_at,
        p.ends_at,
        p.results_visibility
     FROM votes v
     JOIN polls p ON p.id = v.poll_id
     WHERE v.voter_id = $1
     ORDER BY v.updated_at DESC`,
    [req.voter.id],
  );

  return ok(
    res,
    result.rows.map((row) => ({
      ...row,
      poll_computed_status: computePollStatus({
        status: row.poll_status,
        starts_at: row.starts_at,
        ends_at: row.ends_at,
      }),
      vote_changed: new Date(row.updated_at).getTime() > new Date(row.cast_at).getTime(),
    })),
  );
});

router.get('/me/votes/:pollId/history', requireVoter, async (req, res) => {
  const pollId = req.params.pollId;
  const result = await pool.query(
    `SELECT id, poll_id, voter_id, action, previous_choice, new_choice, receipt_hash, created_at
     FROM vote_audit_log
     WHERE poll_id = $1 AND voter_id = $2
     ORDER BY created_at DESC`,
    [pollId, req.voter.id],
  );

  return ok(res, result.rows);
});

router.get('/me/profile', requireVoter, async (req, res) => {
  return ok(res, req.voter);
});

router.get('/receipts/:hash/verify', async (req, res) => {
  const hash = String(req.params.hash || '').trim();
  if (!hash) {
    return fail(res, 'VALIDATION_ERROR', 'Receipt hash required', 400);
  }

  const result = await pool.query(
    `SELECT poll_id, cast_at AS event_time, 'cast'::TEXT AS action
     FROM votes
     WHERE receipt_hash = $1
     UNION ALL
     SELECT poll_id, created_at AS event_time, action
     FROM vote_audit_log
     WHERE receipt_hash = $1
     ORDER BY event_time DESC
     LIMIT 1`,
    [hash],
  );

  if (!result.rows.length) {
    return ok(res, { valid: false });
  }

  const row = result.rows[0];
  return ok(res, {
    valid: true,
    poll_id: row.poll_id,
    cast_at: row.event_time,
    action: row.action,
  });
});

export default router;
