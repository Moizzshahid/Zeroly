import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  const { id, status } = await req.json().catch(() => ({}));
  if (typeof id !== 'string' || !['added', 'dismissed'].includes(status)) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  const { error } = await adminDb().from('tool_suggestions').update({ status }).eq('id', id);
  if (error) return NextResponse.json({ error: 'Could not update the suggestion.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
