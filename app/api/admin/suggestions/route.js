import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { logAdmin } from '@/lib/adminLog';

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  const { id, status } = await req.json().catch(() => ({}));
  if (typeof id !== 'string' || !['added', 'dismissed'].includes(status)) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  const db = adminDb();
  const { error } = await db.from('tool_suggestions').update({ status }).eq('id', id);
  if (error) return NextResponse.json({ error: 'Could not update the suggestion.' }, { status: 500 });
  await logAdmin(db, status === 'added' ? 'Marked a suggestion as done' : 'Dismissed a suggestion', id);
  return NextResponse.json({ ok: true });
}
