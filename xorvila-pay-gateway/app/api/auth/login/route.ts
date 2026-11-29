import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, ADMIN_COOKIE_MAX_AGE, createAdminSession } from '@/lib/security/adminSession';
import crypto from 'crypto';
import { rateLimiters } from '@/lib/security/rateLimiter';

export const runtime = 'nodejs';
function safeEqual(a: string, b: string) {
  const x = crypto.createHash('sha256').update(a).digest();
  const y = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(x, y);
}

export async function POST(req: NextRequest) {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = (forwarded ? forwarded.split(',')[0].trim() : '') || req.headers.get('x-real-ip') || 'unknown';
  const limit = rateLimiters.adminLogin.check(ip);
  if (!limit.allowed) return NextResponse.json({ success: false, error: 'Too many login attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(Math.ceil((limit.retryAfterMs || 60000) / 1000)) } });
  const configured = process.env.DASHBOARD_PASSWORD;
  if (!configured) return NextResponse.json({ success: false, error: 'Set DASHBOARD_PASSWORD on the server first.' }, { status: 503 });
  let body: { password?: string } = {};
  try { body = await req.json(); } catch { return NextResponse.json({ success: false, error: 'Invalid request.' }, { status: 400 }); }
  if (typeof body.password !== 'string' || !safeEqual(body.password, configured)) {
    return NextResponse.json({ success: false, error: 'Incorrect password.' }, { status: 401 });
  }
  let token: string;
  try { token = createAdminSession(); } catch (e) {
    return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'Session configuration error.' }, { status: 503 });
  }
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: ADMIN_COOKIE_MAX_AGE });
  return response;
}
