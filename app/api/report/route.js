import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabaseAdmin';

const reply = (body, status = 200) => NextResponse.json(body, { status });

// Visitors can tell us a plan looks wrong. Only our server writes it, and each person is limited.
export async function POST(req) {
  try {
    const { slug, message, website } = await req.json().catch(() => ({}));
    if (website) return reply({ ok: true }); // hidden field that only bots fill in
    const text = typeof message === 'string' ? message.trim() : '';
    if (typeof slug !== 'string' || text.length < 5 || text.length > 600) return reply({ error: 'Please write a few words about what looks wrong (up to 600 characters).' }, 400);
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return reply({ error: 'Reports are switched off right now.' }, 503);

    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    const ipHash = crypto.createHash('sha256').update(`${ip}:${process.env.ADMIN_SECRET || 'zeroly'}`).digest('hex').slice(0, 32);

    const db = adminDb();
    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count } = await db.from('tool_reports').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', since);
    if ((count ?? 0) >= 3) return reply({ error: 'You’ve sent a few already. Please try again in an hour.' }, 429);

    const { data: tool } = await db.from('tools').select('id').eq('slug', slug).maybeSingle();
    if (!tool) return reply({ error: 'We couldn’t find that tool.' }, 404);

    const { error } = await db.from('tool_reports').insert({ tool_id: tool.id, message: text, ip_hash: ipHash });
    if (error) return reply({ error: 'We couldn’t save that. Please try again later.' }, 500);
    return reply({ ok: true });
  } catch (e) {
    console.error('report failed:', e);
    return reply({ error: 'Something went wrong. Please try again later.' }, 500);
  }
}
