import express from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../api-server.js';
import {
  acceptInviteSchema,
  moderatorApplySchema,
  moderatorLoginSchema,
  pollCreateSchema,
  pollUpdateSchema,
} from '../voting/schemas/index.js';
import { fail, ok, parseWithSchema } from '../voting/utils.js';
import { authLoginLimiter, moderatorApplyLimiter } from '../middleware/voting-rate-limit.js';
import { clearSessionCookie, hashToken, setSessionCookie, signModeratorToken, verifyModeratorInviteToken } from '../services/auth-tokens.js';
import { requireModerator } from '../middleware/voting-auth.js';
import { computePollStatus, getPollResultPayload } from '../services/voting-polls.js';
import { writeAdminAudit } from '../services/voting-audit.js';

const router = express.Router();

function mapPoll(row) {
  return { ...row, computed_status: computePollStatus(row) };
}

router.post('/apply', moderatorApplyLimiter, async (req, res) => {
  const parsed = parseWithSchema(moderatorApplySchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const payload = parsed.data;
  const result = await pool.query(
    `INSERT INTO moderator_applications (email, full_name, designation, ministry, notes, status)
     VALUES ($1, $2, $3, $4, $5, 'pending')
     RETURNING id`,
    [payload.email.toLowerCase(), payload.full_name, payload.designation, payload.ministry ?? null, payload.notes ?? null],
  );

  return ok(res, { applicationId: result.rows[0].id });
});

router.post('/login', authLoginLimiter, async (req, res) => {
  const parsed = parseWithSchema(moderatorLoginSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const { email, password } = parsed.data;
  const result = await pool.query(
    `SELECT id, email, password_hash, status, full_name, designation, ministry
     FROM moderators
     WHERE lower(email) = lower($1)`,
    [email],
  );

  if (!result.rows.length) {
    return fail(res, 'UNAUTHORIZED', 'Invalid credentials', 401);
  }

  const moderator = result.rows[0];
  if (moderator.status === 'revoked') {
    return fail(res, 'FORBIDDEN', 'Moderator access revoked', 403);
  }
  if (moderator.status !== 'active' || !moderator.password_hash) {
    return fail(res, 'UNAUTHORIZED', 'Invite must be accepted before login', 401);
  }

  const passwordOk = await bcrypt.compare(password, moderator.password_hash);
  if (!passwordOk) {
    return fail(res, 'UNAUTHORIZED', 'Invalid credentials', 401);
  }

  const token = signModeratorToken(moderator.id);
  setSessionCookie(res, 'moderator', token);

  await writeAdminAudit({
    actorId: moderator.id,
    actorRole: 'moderator',
    action: 'moderator_login',
    targetId: moderator.id,
    details: {
      ip: req.ip,
      userAgent: req.get('user-agent') || null,
    },
  });

  return ok(res, { id: moderator.id, email: moderator.email, full_name: moderator.full_name });
});

router.post('/accept-invite', authLoginLimiter, async (req, res) => {
  const parsed = parseWithSchema(acceptInviteSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  let decoded;
  try {
    decoded = verifyModeratorInviteToken(parsed.data.inviteToken);
  } catch {
    return fail(res, 'UNAUTHORIZED', 'Invite token invalid or expired', 401);
  }

  const inviteHash = hashToken(parsed.data.inviteToken);
  const rowResult = await pool.query(
    `SELECT id, email, status, invite_token_hash, invite_expires_at
     FROM moderators
     WHERE id = $1`,
    [decoded.moderatorId],
  );

  if (!rowResult.rows.length) {
    return fail(res, 'UNAUTHORIZED', 'Invite not found', 401);
  }

  const moderator = rowResult.rows[0];
  if (moderator.status === 'revoked') {
    return fail(res, 'FORBIDDEN', 'Moderator has been revoked', 403);
  }
  if (!moderator.invite_token_hash || moderator.invite_token_hash !== inviteHash) {
    return fail(res, 'UNAUTHORIZED', 'Invite token mismatch', 401);
  }
  if (!moderator.invite_expires_at || new Date(moderator.invite_expires_at).getTime() <= Date.now()) {
    return fail(res, 'UNAUTHORIZED', 'Invite token expired', 401);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const updated = await pool.query(
    `UPDATE moderators
     SET password_hash = $2,
         full_name = COALESCE($3, full_name),
         designation = $4,
         ministry = $5,
         status = 'active',
         activated_at = now(),
         invite_token_hash = NULL,
         invite_expires_at = NULL
     WHERE id = $1
     RETURNING id, email, full_name, designation, ministry`,
    [
      moderator.id,
      passwordHash,
      parsed.data.full_name ?? null,
      parsed.data.designation,
      parsed.data.ministry ?? null,
    ],
  );

  const token = signModeratorToken(updated.rows[0].id);
  setSessionCookie(res, 'moderator', token);
  return ok(res, updated.rows[0]);
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res, 'moderator');
  return ok(res, { ok: true });
});

router.post('/polls', requireModerator, async (req, res) => {
  const parsed = parseWithSchema(pollCreateSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const payload = parsed.data;
  const result = await pool.query(
    `INSERT INTO polls (
      moderator_id, title, description, question_type, options,
      scope_type, scope_constituency_ids, results_visibility,
      starts_at, ends_at, status
    )
    VALUES (
      $1, $2, $3, $4, $5::jsonb,
      $6, $7, $8, $9, $10,
      CASE
        WHEN now() < $9::timestamptz THEN 'scheduled'
        WHEN now() >= $10::timestamptz THEN 'closed'
        ELSE 'active'
      END
    )
    RETURNING *`,
    [
      req.moderator.id,
      payload.title,
      payload.description ?? null,
      payload.question_type,
      payload.options ? JSON.stringify(payload.options) : null,
      payload.scope_type,
      payload.scope_type === 'constituencies' ? payload.scope_constituency_ids : null,
      payload.results_visibility,
      payload.starts_at,
      payload.ends_at,
    ],
  );

  await writeAdminAudit({
    actorId: req.moderator.id,
    actorRole: 'moderator',
    action: 'moderator_create_poll',
    targetId: result.rows[0].id,
    details: { ip: req.ip, userAgent: req.get('user-agent') || null },
  });

  return ok(res, mapPoll(result.rows[0]));
});

router.get('/polls', requireModerator, async (req, res) => {
  const result = await pool.query(
    `SELECT p.*,
            COALESCE(v.cnt, 0)::int AS vote_count
     FROM polls p
     LEFT JOIN (
       SELECT poll_id, COUNT(*)::int AS cnt
       FROM votes
       GROUP BY poll_id
     ) v ON v.poll_id = p.id
     WHERE p.moderator_id = $1
     ORDER BY p.created_at DESC`,
    [req.moderator.id],
  );
  return ok(res, result.rows.map(mapPoll));
});

router.get('/polls/:id', requireModerator, async (req, res) => {
  const pollResult = await pool.query(
    `SELECT *
     FROM polls
     WHERE id = $1 AND moderator_id = $2`,
    [req.params.id, req.moderator.id],
  );

  if (!pollResult.rows.length) {
    return fail(res, 'FORBIDDEN', 'Poll not found for moderator', 404);
  }

  const poll = pollResult.rows[0];
  const [results, voteCountResult] = await Promise.all([
    getPollResultPayload(poll.id),
    pool.query('SELECT COUNT(*)::int AS count FROM votes WHERE poll_id = $1', [poll.id]),
  ]);

  return ok(res, {
    ...mapPoll(poll),
    vote_count: voteCountResult.rows[0].count,
    results,
  });
});

router.put('/polls/:id', requireModerator, async (req, res) => {
  const parsed = parseWithSchema(pollUpdateSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const pollResult = await pool.query(
    `SELECT id, moderator_id, starts_at, ends_at, status
     FROM polls
     WHERE id = $1`,
    [req.params.id],
  );
  if (!pollResult.rows.length || pollResult.rows[0].moderator_id !== req.moderator.id) {
    return fail(res, 'FORBIDDEN', 'Poll not found for moderator', 404);
  }

  const voteCountResult = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM votes
     WHERE poll_id = $1`,
    [req.params.id],
  );
  if (voteCountResult.rows[0].count > 0) {
    return fail(res, 'EDIT_LOCKED_VOTES_EXIST', 'Poll is locked because votes exist', 403);
  }

  const updates = [];
  const params = [req.params.id];

  if (parsed.data.title !== undefined) {
    params.push(parsed.data.title);
    updates.push(`title = $${params.length}`);
  }
  if (parsed.data.description !== undefined) {
    params.push(parsed.data.description);
    updates.push(`description = $${params.length}`);
  }
  if (parsed.data.ends_at !== undefined) {
    const startsAt = new Date(pollResult.rows[0].starts_at).getTime();
    const endsAt = new Date(parsed.data.ends_at).getTime();
    if (endsAt <= startsAt) {
      return fail(res, 'VALIDATION_ERROR', 'ends_at must be after starts_at', 400);
    }
    params.push(parsed.data.ends_at);
    updates.push(`ends_at = $${params.length}`);
  }

  if (!updates.length) {
    return fail(res, 'VALIDATION_ERROR', 'No editable fields provided', 400);
  }

  const result = await pool.query(
    `UPDATE polls
     SET ${updates.join(', ')}
     WHERE id = $1
     RETURNING *`,
    params,
  );

  await writeAdminAudit({
    actorId: req.moderator.id,
    actorRole: 'moderator',
    action: 'moderator_edit_poll',
    targetId: req.params.id,
    details: { fields: Object.keys(parsed.data) },
  });

  return ok(res, mapPoll(result.rows[0]));
});

router.delete('/polls/:id', requireModerator, async (req, res) => {
  const pollResult = await pool.query(
    `SELECT id, moderator_id, status
     FROM polls
     WHERE id = $1`,
    [req.params.id],
  );
  if (!pollResult.rows.length || pollResult.rows[0].moderator_id !== req.moderator.id) {
    return fail(res, 'FORBIDDEN', 'Poll not found for moderator', 404);
  }

  const voteCount = await pool.query('SELECT COUNT(*)::int AS count FROM votes WHERE poll_id = $1', [
    req.params.id,
  ]);
  if (voteCount.rows[0].count > 0) {
    return fail(res, 'FORBIDDEN', 'Cannot delete poll with votes', 403);
  }

  await pool.query(
    `UPDATE polls
     SET status = 'removed', removed_reason = 'removed_by_moderator'
     WHERE id = $1`,
    [req.params.id],
  );

  await writeAdminAudit({
    actorId: req.moderator.id,
    actorRole: 'moderator',
    action: 'moderator_delete_poll',
    targetId: req.params.id,
    details: { ip: req.ip, userAgent: req.get('user-agent') || null },
  });

  return ok(res, { ok: true });
});

export default router;
