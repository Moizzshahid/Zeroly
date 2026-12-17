import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { logAdmin } from '@/lib/adminLog';
import { probe } from '@/lib/extract.mjs';
import { draftOffersFromText, draftOffersFromImage, verifyOffers, KIND_LIST } from '@/lib/offers.mjs';

export const maxDuration = 60;
const fail = (error, status = 400) => NextResponse.json({ error }, { status });
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const url = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
};
const date = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const body = await req.json().catch(() => ({}));
    const db = adminDb();

    // 1. Draft from a link, pasted text or a screenshot. Nothing is saved yet: you review the draft first.
    if (body.action === 'draft') {
      if (!process.env.GEMINI_API_KEY) return fail('GEMINI_API_KEY is missing on Vercel, so the AI can’t read pages yet.', 503);
      const toolName = str(body.toolName, 80);
      let drafts;
      let source = null;
      if (typeof body.image === 'string' && body.image) {
        if (body.image.length > 5_000_000) return fail('That screenshot is too large. Try a smaller one.');
        drafts = verifyOffers('', await draftOffersFromImage(toolName, body.image, body.mime === 'image/png' ? 'image/png' : 'image/jpeg'), { fromImage: true });
      } else if (body.url) {
        source = url(body.url);
        if (!source) return fail('That doesn’t look like a web address.');
        const p = await probe(source);
        if (p.state === 'blocked') return fail('That site asks robots not to read it. Paste the text or upload a screenshot instead.');
        if (p.state !== 'ok') return fail('We couldn’t read that page (it may need JavaScript). Paste the text or upload a screenshot instead.');
        drafts = verifyOffers(p.text, await draftOffersFromText(toolName, p.text));
      } else if (body.text) {
        const text = str(body.text, 20000);
        if (text.length < 40) return fail('Paste a little more text so the AI has something to read.');
        drafts = verifyOffers(text, await draftOffersFromText(toolName, text));
      } else {
        return fail('Add a link, some text or a screenshot.');
      }
      return NextResponse.json({ ok: true, source, drafts });
    }

    // 2. Save (create or update) one offer.
    if (body.action === 'save') {
      const o = body.offer ?? {};
      const title = str(o.title, 120);
      if (title.length < 6) return fail('Give the offer a clear title (at least 6 characters).');
      const status = ['pending', 'published'].includes(body.status) ? body.status : 'pending';
      let toolSlug = str(o.tool_slug, 80) || null;
      if (toolSlug) {
        const { data: t } = await db.from('tools').select('slug').eq('slug', toolSlug).maybeSingle();
        if (!t) return fail('That tool was not found.', 404);
      }
      const row = {
        tool_slug: toolSlug,
        title,
        summary: str(o.summary, 400) || null,
        kind: KIND_LIST.includes(o.kind) ? o.kind : 'other',
        value_text: str(o.value_text, 100) || null,
        starts_on: date(o.starts_on),
        ends_on: date(o.ends_on),
        source_url: url(o.source_url),
        evidence: str(o.evidence, 240) || null,
        verified: o.verified === true,
        origin: ['ai', 'link', 'image', 'manual'].includes(o.origin) ? o.origin : 'manual',
        status,
        published_at: status === 'published' ? new Date().toISOString() : null,
      };
      const q = typeof o.id === 'string' && o.id ? db.from('offers').update(row).eq('id', o.id) : db.from('offers').insert(row);
      const { error } = await q;
      if (error) return fail('Could not save the offer. Did you run supabase/round2b.sql?', 500);
      await logAdmin(db, status === 'published' ? 'Published an offer' : 'Saved an offer', title);
      revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true });
    }

    // 3. Publish, reject, unpublish or delete.
    if (body.action === 'status' || body.action === 'delete') {
      const id = str(body.id, 60);
      if (!id) return fail('Bad request.');
      const q =
        body.action === 'delete'
          ? db.from('offers').delete().eq('id', id)
          : ['pending', 'published', 'rejected'].includes(body.status)
            ? db.from('offers').update({ status: body.status, published_at: body.status === 'published' ? new Date().toISOString() : null }).eq('id', id)
            : null;
      if (!q) return fail('Bad request.');
      const { error } = await q;
      if (error) return fail('Could not update the offer.', 500);
      await logAdmin(db, body.action === 'delete' ? 'Deleted an offer' : `Marked an offer ${body.status}`, id);
      revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true });
    }
    return fail('Bad request.');
  } catch (e) {
    return fail(e?.message || 'Something went wrong.', 500);
  }
}
