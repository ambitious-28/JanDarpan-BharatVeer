import '../env.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is required for voting subsystem');
}

export const SESSION_CONFIG = {
  admin: {
    cookieName: 'admin_session',
    maxAgeMs: 12 * 60 * 60 * 1000,
  },
  moderator: {
    cookieName: 'moderator_session',
    maxAgeMs: 12 * 60 * 60 * 1000,
  },
  voter: {
    cookieName: 'voter_session',
    maxAgeMs: 30 * 24 * 60 * 60 * 1000,
  },
  tempProfile: {
    maxAgeMs: 10 * 60 * 1000,
  },
  invite: {
    maxAgeMs: 7 * 24 * 60 * 60 * 1000,
  },
};

function baseSign(payload, expiresIn) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

function baseVerify(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function signAdminToken(userId) {
  return baseSign({ role: 'admin', userId }, '12h');
}

export function signModeratorToken(userId) {
  return baseSign({ role: 'moderator', userId }, '12h');
}

export function signVoterToken(voterId, aadhaarHash) {
  return baseSign({ role: 'voter', voterId, aadhaarHash }, '30d');
}

export function signTempProfileToken(aadhaarHash) {
  return baseSign({ purpose: 'complete-profile', aadhaarHash }, '10m');
}

export function signModeratorInviteToken(moderatorId, email) {
  return baseSign({ purpose: 'moderator-invite', moderatorId, email }, '7d');
}

export function verifyToken(token) {
  return baseVerify(token);
}

export function verifyModeratorInviteToken(token) {
  const decoded = baseVerify(token);
  if (decoded.purpose !== 'moderator-invite') {
    throw new Error('Invalid invite token purpose');
  }
  return decoded;
}

export function verifyTempProfileToken(token) {
  const decoded = baseVerify(token);
  if (decoded.purpose !== 'complete-profile') {
    throw new Error('Invalid temp token purpose');
  }
  return decoded;
}

export function setSessionCookie(res, type, token) {
  const cfg = SESSION_CONFIG[type];
  if (!cfg || !cfg.cookieName) return;

  res.cookie(cfg.cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: cfg.maxAgeMs,
    path: '/',
  });
}

export function clearSessionCookie(res, type) {
  const cfg = SESSION_CONFIG[type];
  if (!cfg || !cfg.cookieName) return;
  res.clearCookie(cfg.cookieName, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
