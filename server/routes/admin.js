import express from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../api-server.js';
import {
  adminLoginSchema,
  inviteModeratorSchema,
  rejectApplicationSchema,
  removePollSchema,
  revokeModeratorSchema,
} from '../voting/schemas/index.js';
import { fail, ok, parseWithSchema } from '../voting/utils.js';
import { authLoginLimiter } from '../middleware/voting-rate-limit.js';
import { clearSessionCookie, hashToken, setSessionCookie, signAdminToken, signModeratorInviteToken } from '../services/auth-tokens.js';
import { requireAdmin } from '../middleware/voting-auth.js';
import { writeAdminAudit } from '../services/voting-audit.js';
import { computePollStatus } from '../services/voting-polls.js';

const router = express.Router();

function frontendBase() {
  return process.env.FRONTEND_URL || 'http://localhost:5173';
}

function inviteExpiryIso() {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
}

async function createModeratorInvite(client, { email, invitedBy, profile = null }) {
  const normalizedEmail = email.toLowerCase();
  const existing = await client.query('SELECT id FROM moderators WHERE lower(email) = lower($1)', [normalizedEmail]);

  let moderatorId;
  if (existing.rows.length) {
    moderatorId = existing.rows[0].id;
    await client.query(
      `UPDATE moderators
       SET email = $2,
           status = 'invited',
           invited_by = $3,
           password_hash = NULL,
           full_name = COALESCE($4, full_name),
           designation = COALESCE($5, designation),
           ministry = COALESCE($6, ministry)
       WHERE id = $1`,
      [
        moderatorId,
        normalizedEmail,
        invitedBy,
        profile?.full_name ?? null,
        profile?.designation ?? null,
        profile?.ministry ?? null,
      ],
    );
  } else {
    const inserted = await client.query(
      `INSERT INTO moderators (
        email, status, invited_by, full_name, designation, ministry
      ) VALUES ($1, 'invited', $2, $3, $4, $5)
      RETURNING id`,
      [
        normalizedEmail,
        invitedBy,
        profile?.full_name ?? null,
        profile?.designation ?? null,
        profile?.ministry ?? null,
      ],
    );
    moderatorId = inserted.rows[0].id;
  }

  const inviteToken = signModeratorInviteToken(moderatorId, normalizedEmail);
  const inviteTokenHash = hashToken(inviteToken);
  await client.query(
    `UPDATE moderators
     SET invite_token_hash = $2, invite_expires_at = $3
     WHERE id = $1`,
    [moderatorId, inviteTokenHash, inviteExpiryIso()],
  );

  const inviteLink = `${frontendBase()}/moderator/accept-invite?token=${encodeURIComponent(inviteToken)}`;
  return { moderatorId, inviteLink };
}

router.post('/login', authLoginLimiter, async (req, res) => {
  const parsed = parseWithSchema(adminLoginSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const { email, password } = parsed.data;
  const result = await pool.query(
    `SELECT id, email, password_hash
     FROM admin_users
     WHERE lower(email) = lower($1)`,
    [email],
  );

  if (!result.rows.length) {
    return fail(res, 'UNAUTHORIZED', 'Invalid credentials', 401);
  }

  const admin = result.rows[0];
  const passwordOk = await bcrypt.compare(password, admin.password_hash);
  if (!passwordOk) {
    return fail(res, 'UNAUTHORIZED', 'Invalid credentials', 401);
  }

  const token = signAdminToken(admin.id);
  setSessionCookie(res, 'admin', token);

  await writeAdminAudit({
    actorId: admin.id,
    actorRole: 'admin',
    action: 'admin_login',
    targetId: admin.id,
    details: { ip: req.ip, userAgent: req.get('user-agent') || null },
  });

  return ok(res, { id: admin.id, email: admin.email });
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res, 'admin');
  return ok(res, { ok: true });
});

router.post('/moderators/invite', requireAdmin, async (req, res) => {
  const parsed = parseWithSchema(inviteModeratorSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { moderatorId, inviteLink } = await createModeratorInvite(client, {
      email: parsed.data.email,
      invitedBy: req.admin.id,
    });

    await client.query(
      `INSERT INTO admin_audit_log (actor_id, actor_role, action, target_id, details)
       VALUES ($1, 'admin', 'invite_moderator', $2, $3::jsonb)`,
      [
        req.admin.id,
        moderatorId,
        JSON.stringify({
          email: parsed.data.email.toLowerCase(),
          inviteLink,
          ip: req.ip,
          userAgent: req.get('user-agent') || null,
        }),
      ],
    );
    await client.query('COMMIT');
    return ok(res, { inviteLink });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[admin] invite moderator failed', error);
    return fail(res, 'INTERNAL_ERROR', 'Could not create moderator invite', 500);
  } finally {
    client.release();
  }
});

router.get('/moderators', requireAdmin, async (req, res) => {
  const status = String(req.query.status || '').trim();
  const params = [];
  let where = '';
  if (status) {
    params.push(status);
    where = 'WHERE status = $1';
  }

  const result = await pool.query(
    `SELECT id, email, full_name, designation, ministry, status, invited_by, created_at, activated_at
     FROM moderators
     ${where}
     ORDER BY created_at DESC`,
    params,
  );

  return ok(res, result.rows);
});

router.post('/moderators/:id/revoke', requireAdmin, async (req, res) => {
  const parsed = parseWithSchema(revokeModeratorSchema, req.body || {});
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const result = await pool.query(
    `UPDATE moderators
     SET status = 'revoked', revoke_reason = $2
     WHERE id = $1
     RETURNING id, email, status`,
    [req.params.id, parsed.data.reason ?? null],
  );
  if (!result.rows.length) {
    return fail(res, 'VALIDATION_ERROR', 'Moderator not found', 404);
  }

  await writeAdminAudit({
    actorId: req.admin.id,
    actorRole: 'admin',
    action: 'revoke_moderator',
    targetId: req.params.id,
    details: {
      reason: parsed.data.reason ?? null,
      ip: req.ip,
      userAgent: req.get('user-agent') || null,
    },
  });

  return ok(res, result.rows[0]);
});

router.get('/applications', requireAdmin, async (req, res) => {
  const status = String(req.query.status || '').trim();
  const params = [];
  let where = '';
  if (status) {
    params.push(status);
    where = 'WHERE status = $1';
  }

  const result = await pool.query(
    `SELECT *
     FROM moderator_applications
     ${where}
     ORDER BY created_at DESC`,
    params,
  );

  return ok(res, result.rows);
});

router.post('/applications/:id/approve', requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const appResult = await client.query(
      `SELECT *
       FROM moderator_applications
       WHERE id = $1
       FOR UPDATE`,
      [req.params.id],
    );
    if (!appResult.rows.length) {
      await client.query('ROLLBACK');
      return fail(res, 'VALIDATION_ERROR', 'Application not found', 404);
    }

    const application = appResult.rows[0];
    if (application.status !== 'pending') {
      await client.query('ROLLBACK');
      return fail(res, 'VALIDATION_ERROR', 'Only pending applications can be approved', 400);
    }

    const { moderatorId, inviteLink } = await createModeratorInvite(client, {
      email: application.email,
      invitedBy: req.admin.id,
      profile: {
        full_name: application.full_name,
        designation: application.designation,
        ministry: application.ministry,
      },
    });

    await client.query(
      `UPDATE moderator_applications
       SET status = 'approved',
           reviewed_by = $2,
           reviewed_at = now()
       WHERE id = $1`,
      [application.id, req.admin.id],
    );

    await client.query(
      `INSERT INTO admin_audit_log (actor_id, actor_role, action, target_id, details)
       VALUES ($1, 'admin', 'approve_application', $2, $3::jsonb)`,
      [
        req.admin.id,
        application.id,
        JSON.stringify({
          moderatorId,
          email: application.email,
          inviteLink,
          ip: req.ip,
          userAgent: req.get('user-agent') || null,
        }),
      ],
    );

    await client.query('COMMIT');
    return ok(res, { moderatorId, inviteLink });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[admin] approve application failed', error);
    return fail(res, 'INTERNAL_ERROR', 'Could not approve application', 500);
  } finally {
    client.release();
  }
});

router.post('/applications/:id/reject', requireAdmin, async (req, res) => {
  const parsed = parseWithSchema(rejectApplicationSchema, req.body);
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const result = await pool.query(
    `UPDATE moderator_applications
     SET status = 'rejected',
         reviewed_by = $2,
         review_reason = $3,
         reviewed_at = now()
     WHERE id = $1 AND status = 'pending'
     RETURNING id, email, status, review_reason`,
    [req.params.id, req.admin.id, parsed.data.reason],
  );
  if (!result.rows.length) {
    return fail(res, 'VALIDATION_ERROR', 'Pending application not found', 404);
  }

  await writeAdminAudit({
    actorId: req.admin.id,
    actorRole: 'admin',
    action: 'reject_application',
    targetId: req.params.id,
    details: { reason: parsed.data.reason },
  });

  return ok(res, result.rows[0]);
});

router.get('/polls', requireAdmin, async (req, res) => {
  const result = await pool.query(
    `SELECT p.*,
            m.email AS moderator_email,
            m.full_name AS moderator_name,
            COALESCE(v.cnt, 0)::int AS vote_count
     FROM polls p
     LEFT JOIN moderators m ON m.id = p.moderator_id
     LEFT JOIN (
       SELECT poll_id, COUNT(*)::int AS cnt
       FROM votes
       GROUP BY poll_id
     ) v ON v.poll_id = p.id
     ORDER BY p.created_at DESC`,
  );

  return ok(
    res,
    result.rows.map((row) => ({
      ...row,
      computed_status: computePollStatus(row),
    })),
  );
});

router.delete('/polls/:id', requireAdmin, async (req, res) => {
  const parsed = parseWithSchema(removePollSchema, req.body || {});
  if (!parsed.ok) {
    return fail(res, 'VALIDATION_ERROR', parsed.message, 400);
  }

  const result = await pool.query(
    `UPDATE polls
     SET status = 'removed',
         removed_by = $2,
         removed_reason = $3
     WHERE id = $1
     RETURNING id, title, status`,
    [req.params.id, req.admin.id, parsed.data.reason ?? null],
  );
  if (!result.rows.length) {
    return fail(res, 'VALIDATION_ERROR', 'Poll not found', 404);
  }

  await writeAdminAudit({
    actorId: req.admin.id,
    actorRole: 'admin',
    action: 'remove_poll',
    targetId: req.params.id,
    details: { reason: parsed.data.reason ?? null },
  });

  return ok(res, result.rows[0]);
});

router.get('/audit-log', requireAdmin, async (req, res) => {
  const action = String(req.query.action || '').trim();
  const actorId = String(req.query.actor_id || '').trim();
  const from = String(req.query.from || '').trim();
  const to = String(req.query.to || '').trim();
  const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(req.query.page_size || '25'), 10) || 25));
  const offset = (page - 1) * pageSize;

  const params = [];
  const where = ['1=1'];
  if (action) {
    params.push(action);
    where.push(`action = $${params.length}`);
  }
  if (actorId) {
    params.push(actorId);
    where.push(`actor_id = $${params.length}`);
  }
  if (from) {
    params.push(from);
    where.push(`created_at >= $${params.length}::timestamptz`);
  }
  if (to) {
    params.push(to);
    where.push(`created_at <= $${params.length}::timestamptz`);
  }

  const countQuery = `SELECT COUNT(*)::int AS total FROM admin_audit_log WHERE ${where.join(' AND ')}`;
  const countResult = await pool.query(countQuery, params);
  const total = countResult.rows[0].total;

  params.push(pageSize, offset);
  const listQuery = `
    SELECT *
    FROM admin_audit_log
    WHERE ${where.join(' AND ')}
    ORDER BY created_at DESC
    LIMIT $${params.length - 1}
    OFFSET $${params.length}
  `;
  const listResult = await pool.query(listQuery, params);

  return ok(res, {
    rows: listResult.rows,
    pagination: {
      page,
      page_size: pageSize,
      total,
      total_pages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
});

export default router;
