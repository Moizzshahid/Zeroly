import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabaseAdmin';

const reply = (body, status = 200) => NextResponse.json(body, { status });
const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');

// Visitors can suggest a tool or an offer. Only our server writes it, and each person is limited.
export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    if (b.website) return reply({ ok: true }); // hidden field that only bots fill in
    const kind = b.kind === 'offer' ? 'offer' : 'tool';
    const name = clean(b.name, 80);
    const note = clean(b.note, 300);
    let link = clean(b.url, 300);
    if (name.length < 2) return reply({ error: kind === 'offer' ? 'Tell us what the offer is, in a few words.' : 'What is the tool called?' }, 400);
    if (link) {
      try {
        const u = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`);
        link = u.toString();
      } catch {
        return reply({ error: 'That link doesn’t look right. Try the full address, like https://example.com.' }, 400);
      }
    } else if (kind === 'tool') {
      return reply({ error: 'Add the tool’s website so we can find it.' }, 400);
    }
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return reply({ error: 'Suggestions are switched off right now.' }, 503);

    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    const ipHash = crypto.createHash('sha256').update(`${ip}:${process.env.ADMIN_SECRET || 'zeroly'}`).digest('hex').slice(0, 32);
    const db = adminDb();
    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count } = await db.from('tool_suggestions').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', since);
    if ((count ?? 0) >= 5) return reply({ error: 'You’ve sent a few already. Please try again in an hour.' }, 429);

    const { error } = await db.from('tool_suggestions').insert({ kind, name, url: link || null, note: note || null, ip_hash: ipHash });
    if (error) return reply({ error: 'We couldn’t save that. Please try again later.' }, 500);
    return reply({ ok: true });
  } catch (e) {
    console.error('suggest failed:', e);
    return reply({ error: 'Something went wrong. Please try again later.' }, 500);
  }
}
