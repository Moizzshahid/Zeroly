import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';

const TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg' };
const fail = (error, status) => NextResponse.json({ error }, { status });

export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const { toolId, image, mime } = await req.json().catch(() => ({}));
    const ext = TYPES[mime];
    if (!toolId || !ext) return fail('Choose a tool and a PNG, JPG, WebP or SVG image.', 400);
    if (typeof image !== 'string' || image.length < 100 || image.length > 700_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) return fail('That image is too large or not valid. Try one under 400 KB.', 400);

    const buf = Buffer.from(image, 'base64');
    if (ext === 'svg' && /<script|onload\s*=|javascript:/i.test(buf.toString('utf8'))) return fail('That SVG contains scripts, so it can’t be used.', 400);

    const db = adminDb();
    const { data: t } = await db.from('tools').select('id,slug').eq('id', toolId).maybeSingle();
    if (!t) return fail('That tool was not found.', 404);

    const path = `${t.slug}-${Date.now()}.${ext}`;
    const { error } = await db.storage.from('logos').upload(path, buf, { contentType: mime, upsert: false, cacheControl: '31536000' });
    if (error) return fail(`Upload failed: ${error.message}`, 500);
    const { data: pub } = db.storage.from('logos').getPublicUrl(path);
    await db.from('tools').update({ logo_url: pub.publicUrl }).eq('id', t.id);

    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('admin logo failed:', e);
    return fail(`Server error: ${e?.message || 'unknown'}`, 500);
  }
}
