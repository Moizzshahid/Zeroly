import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';

const flag = (v) => (v === 'true' ? true : v === 'false' ? false : null);

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  const { id, status, card, pakistan } = await req.json().catch(() => ({}));
  if (!id || !['approved', 'rejected'].includes(status)) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });

  const db = adminDb();
  const { data: s } = await db.from('change_suggestions').select('tool_id,proposed').eq('id', id).eq('status', 'pending').maybeSingle();
  if (!s) return NextResponse.json({ error: 'That suggestion was already handled.' }, { status: 409 });

  // If you tested sign-up yourself, your answer about the card replaces what the page said.
  if (status === 'approved' && flag(card) !== null) {
    await db.from('change_suggestions').update({ proposed: { ...s.proposed, needs_card: flag(card) } }).eq('id', id);
  }

  // Approving flips the status; a database trigger then saves the plans and marks the tool confirmed.
  const { data, error } = await db.from('change_suggestions').update({ status }).eq('id', id).eq('status', 'pending').select('id');
  if (error || !data?.length) return NextResponse.json({ error: 'That suggestion was already handled.' }, { status: 409 });

  if (status === 'approved' && flag(pakistan) !== null) {
    await db.from('tools').update({ works_in_pakistan: flag(pakistan) }).eq('id', s.tool_id);
  }

  // Show the change on the public pages right away instead of waiting for the cache to expire.
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
