import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

function limiter(handler) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    ...handler,
  });
}

export const otpIpLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    ok: false,
    error: { code: 'RATE_LIMITED', message: 'Too many OTP requests from this IP' },
  },
});

export const authLoginLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    ok: false,
    error: { code: 'RATE_LIMITED', message: 'Too many login attempts from this IP' },
  },
});

export const voteLimiter = limiter({
  windowMs: 5 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => req.voter?.id || ipKeyGenerator(req.ip),
  message: {
    ok: false,
    error: { code: 'RATE_LIMITED', message: 'Too many vote requests' },
  },
});

export const moderatorApplyLimiter = limiter({
  windowMs: 24 * 60 * 60 * 1000,
  max: 3,
  message: {
    ok: false,
    error: { code: 'RATE_LIMITED', message: 'Too many moderator applications from this IP today' },
  },
});

const otpHashAttempts = new Map();

function pruneMapBucket(key, windowMs) {
  const now = Date.now();
  const bucket = otpHashAttempts.get(key) || [];
  const fresh = bucket.filter((ts) => now - ts < windowMs);
  otpHashAttempts.set(key, fresh);
  return fresh;
}

export function enforceOtpHashRate(hash, max = 3, windowMs = 15 * 60 * 1000) {
  const bucket = pruneMapBucket(hash, windowMs);
  if (bucket.length >= max) {
    return false;
  }
  bucket.push(Date.now());
  otpHashAttempts.set(hash, bucket);
  return true;
}
