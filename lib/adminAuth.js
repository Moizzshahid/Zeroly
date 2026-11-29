import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'zeroly_admin';
const HOURS = 8;

const sign = (value) => crypto.createHmac('sha256', process.env.ADMIN_SECRET).update(value).digest('hex');

export const adminConfigured = () =>
  Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY);

export function makeToken() {
  const exp = String(Date.now() + HOURS * 3600 * 1000);
  return `${exp}.${sign(exp)}`;
}

export function passwordOk(input) {
  const want = process.env.ADMIN_PASSWORD;
  if (!want || !input) return false;
  const a = crypto.createHash('sha256').update(String(input)).digest();
  const b = crypto.createHash('sha256').update(want).digest();
  return crypto.timingSafeEqual(a, b);
}

export function isAdmin() {
  if (!process.env.ADMIN_SECRET) return false;
  const token = cookies().get(COOKIE)?.value;
  if (!token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  const a = Buffer.from(sig);
  const b = Buffer.from(good);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: HOURS * 3600,
});
