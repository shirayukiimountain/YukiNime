import { NextResponse } from 'next/server';
import { PROVIDER_COOKIE, normalizeProvider } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const provider = normalizeProvider(body?.provider);
  const res = NextResponse.json({ ok: true, provider });
  res.cookies.set(PROVIDER_COOKIE, provider, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    httpOnly: false,
  });
  return res;
}
