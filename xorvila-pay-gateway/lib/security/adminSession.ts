import crypto from 'crypto';

const COOKIE = 'xorvila_admin_session';
const TTL_SECONDS = 60 * 60 * 12;

function secret() {
  const value = process.env.DASHBOARD_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('DASHBOARD_SESSION_SECRET must be at least 32 characters.');
  return value;
}

export function createAdminSession() {
  const expires = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const signature = crypto.createHmac('sha256', secret()).update(String(expires)).digest('hex');
  return `${expires}.${signature}`;
}

export function verifyAdminSession(token?: string | null) {
  if (!token) return false;
  try {
  const [expiryText, signature] = token.split('.');
  const expiry = Number(expiryText);
  if (!Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now() / 1000) || !signature) return false;
  const expected = crypto.createHmac('sha256', secret()).update(String(expiry)).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, 'hex'); } catch { return false; }
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
  } catch { return false; }
}

export const ADMIN_COOKIE = COOKIE;
export const ADMIN_COOKIE_MAX_AGE = TTL_SECONDS;
