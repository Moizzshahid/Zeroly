import { NextResponse } from 'next/server';
import { logAdmin } from '@/lib/adminLog';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  const { id, ids, status } = await req.json().catch(() => ({}));
  const list = (Array.isArray(ids) ? ids : id ? [id] : []).filter((x) => typeof x === 'string').slice(0, 100);
  if (!list.length || !['approved', 'rejected'].includes(status)) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });

  // Approving flips the status; a database trigger then saves the plans and marks the tool confirmed.
  const { data, error } = await adminDb().from('change_suggestions').update({ status }).in('id', list).eq('status', 'pending').select('id');
  if (error || !data?.length) return NextResponse.json({ error: 'Those suggestions were already handled.' }, { status: 409 });

  revalidatePath('/', 'layout');
  await logAdmin(adminDb(), status === 'approved' ? 'Approved plan changes' : 'Rejected plan changes', `${data.length} item${data.length === 1 ? '' : 's'}`);
  return NextResponse.json({ ok: true, count: data.length });
}
