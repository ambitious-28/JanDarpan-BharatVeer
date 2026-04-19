import '../env.js';
import crypto from 'crypto';

const APP_SALT = process.env.APP_SALT;
export const DEMO_REGISTRY_SALT = 'demo_uidai_seed_v1';

if (!APP_SALT) {
  throw new Error('APP_SALT is required for voting subsystem');
}

// Verhoeff tables
const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const p = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

const inv = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

function verhoeffChecksum(numStr) {
  let c = 0;
  const digits = numStr.split('').reverse().map((x) => Number(x));
  for (let i = 0; i < digits.length; i += 1) {
    c = d[c][p[i % 8][digits[i]]];
  }
  return c;
}

function generateVerhoeffDigit(numStr) {
  let c = 0;
  const digits = numStr.split('').reverse().map((x) => Number(x));
  for (let i = 0; i < digits.length; i += 1) {
    c = d[c][p[(i + 1) % 8][digits[i]]];
  }
  return String(inv[c]);
}

export function isValidAadhaar(aadhaarStr) {
  if (typeof aadhaarStr !== 'string') return false;
  if (!/^\d{12}$/.test(aadhaarStr)) return false;
  return verhoeffChecksum(aadhaarStr) === 0;
}

export function generateValidAadhaar() {
  const base = Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join('');
  return `${base}${generateVerhoeffDigit(base)}`;
}

export function hashAadhaarWithSalt(aadhaarStr, salt) {
  return crypto.createHash('sha256').update(`${aadhaarStr}${salt}`).digest('hex');
}

export function hashAadhaar(aadhaarStr) {
  return hashAadhaarWithSalt(aadhaarStr, APP_SALT);
}

export function maskAadhaar(aadhaarStr) {
  if (!aadhaarStr || aadhaarStr.length < 4) return 'XXXX XXXX XXXX';
  return `XXXX XXXX ${aadhaarStr.slice(-4)}`;
}

export function normalizeAadhaar(aadhaarStr) {
  return String(aadhaarStr || '').replace(/\s+/g, '');
}
