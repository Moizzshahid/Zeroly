import { NextResponse } from 'next/server';
import { COOKIE, makeToken, passwordOk, adminConfigured, cookieOptions } from '@/lib/adminAuth';

export async function POST(req) {
  if (!adminConfigured()) return NextResponse.json({ error: 'Admin is not set up yet.' }, { status: 503 });
  const { password } = await req.json().catch(() => ({}));
  if (!passwordOk(password)) {
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: 'That password is not correct.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, makeToken(), cookieOptions());
  return res;
}
