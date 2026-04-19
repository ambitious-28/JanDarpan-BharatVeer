import { pool } from '../api-server.js';
import { verifyToken } from '../services/auth-tokens.js';

function readCookieToken(req, cookieName) {
  return req.cookies?.[cookieName] || null;
}

function unauthorized(res) {
  return res.status(401).json({
    ok: false,
    error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
  });
}

function forbidden(res, message = 'Insufficient permissions') {
  return res.status(403).json({
    ok: false,
    error: { code: 'FORBIDDEN', message },
  });
}

export async function requireAdmin(req, res, next) {
  try {
    const token = readCookieToken(req, 'admin_session');
    if (!token) return unauthorized(res);

    const decoded = verifyToken(token);
    if (decoded.role !== 'admin' || !decoded.userId) return forbidden(res);

    const result = await pool.query('SELECT id, email FROM admin_users WHERE id = $1', [decoded.userId]);
    if (!result.rows.length) return unauthorized(res);

    req.admin = result.rows[0];
    return next();
  } catch {
    return unauthorized(res);
  }
}

export async function requireModerator(req, res, next) {
  try {
    const token = readCookieToken(req, 'moderator_session');
    if (!token) return unauthorized(res);

    const decoded = verifyToken(token);
    if (decoded.role !== 'moderator' || !decoded.userId) return forbidden(res);

    const result = await pool.query(
      `SELECT id, email, status, full_name, designation, ministry
       FROM moderators WHERE id = $1`,
      [decoded.userId],
    );
    if (!result.rows.length) return unauthorized(res);
    if (result.rows[0].status === 'revoked') {
      return forbidden(res, 'Moderator access revoked');
    }

    req.moderator = result.rows[0];
    return next();
  } catch {
    return unauthorized(res);
  }
}

export async function requireVoter(req, res, next) {
  try {
    const token = readCookieToken(req, 'voter_session');
    if (!token) return unauthorized(res);

    const decoded = verifyToken(token);
    if (decoded.role !== 'voter' || !decoded.voterId || !decoded.aadhaarHash) {
      return forbidden(res);
    }

    const result = await pool.query(
      `SELECT id, aadhaar_hash, age_range, gender, constituency_id, registration_source
       FROM voters WHERE id = $1`,
      [decoded.voterId],
    );
    if (!result.rows.length) return unauthorized(res);
    if (result.rows[0].aadhaar_hash !== decoded.aadhaarHash) return unauthorized(res);

    req.voter = result.rows[0];
    return next();
  } catch {
    return unauthorized(res);
  }
}

export async function getOptionalVoter(req) {
  try {
    const token = readCookieToken(req, 'voter_session');
    if (!token) return null;
    const decoded = verifyToken(token);
    if (decoded.role !== 'voter' || !decoded.voterId) return null;

    const result = await pool.query(
      `SELECT id, aadhaar_hash, age_range, gender, constituency_id, registration_source
       FROM voters WHERE id = $1`,
      [decoded.voterId],
    );

    return result.rows[0] || null;
  } catch {
    return null;
  }
}

