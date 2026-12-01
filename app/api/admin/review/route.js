import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  const { id, status } = await req.json().catch(() => ({}));
  if (!id || !['approved', 'rejected'].includes(status)) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });

  // Approving flips the status; a database trigger then saves the plans and marks the tool confirmed.
  const { data, error } = await adminDb().from('change_suggestions').update({ status }).eq('id', id).eq('status', 'pending').select('id');
  if (error || !data?.length) return NextResponse.json({ error: 'That suggestion was already handled.' }, { status: 409 });

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
