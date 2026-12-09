import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { syncModels } from '@/lib/models.mjs';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST() {
  if (!isAdmin()) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  try {
    const r = await syncModels(adminDb());
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    console.error('model sync failed:', e);
    return NextResponse.json({ error: e?.message || 'The refresh failed.' }, { status: 502 });
  }
}
