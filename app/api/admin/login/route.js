import { NextResponse } from 'next/server';
import { COOKIE, makeToken, passwordOk, adminConfigured, cookieOptions } from '@/lib/adminAuth';
import { clientKey, lockState, recordFailure, clearFailures } from '@/lib/loginLimit';

export async function POST(req) {
  if (!adminConfigured()) return NextResponse.json({ error: 'Admin is not set up yet.' }, { status: 503 });

  // Check the lock first, so a locked-out guesser learns nothing about the password.
  const key = clientKey(req);
  const lock = await lockState(key);
  if (lock.locked) {
    return NextResponse.json(
      { error: `Too many wrong tries. Please wait ${lock.retryMinutes} minutes and try again.` },
      { status: 429, headers: { 'Retry-After': String(lock.retryMinutes * 60) } }
    );
  }

  const { password } = await req.json().catch(() => ({}));
  if (!passwordOk(password)) {
    await recordFailure(key);
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: 'That password is not correct.' }, { status: 401 });
  }

  await clearFailures(key);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, makeToken(), cookieOptions());
  return res;
}
