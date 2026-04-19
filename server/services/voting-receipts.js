import '../env.js';
import crypto from 'crypto';

const APP_SALT = process.env.APP_SALT;

if (!APP_SALT) {
  throw new Error('APP_SALT is required for voting subsystem');
}

export function generateReceiptHash({ voterId, pollId, choice, eventTimeIso }) {
  const payload = `${voterId}${pollId}${JSON.stringify(choice)}${eventTimeIso}${APP_SALT}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}
