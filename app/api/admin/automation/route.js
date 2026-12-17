import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { adminDb } from '@/lib/supabaseAdmin';
import { logAdmin } from '@/lib/adminLog';

const FILES = { 'check-tools': 'check-tools.yml', 'find-offers': 'find-offers.yml' };
const repo = () => process.env.GITHUB_REPO || 'Moizzshahid/Zeroly';
const gh = (path, init = {}) =>
  fetch(`https://api.github.com/repos/${repo()}/${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'zeroly-admin',
      ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Starts the checks that run on GitHub (they take minutes to hours, far longer than a web request may last).
export async function POST(req) {
  try {
    if (!isAdmin()) return fail('Please log in again.', 401);
    const b = await req.json().catch(() => ({}));

    if (b.action === 'status') {
      const out = {};
      for (const [name, file] of Object.entries(FILES)) {
        const r = await gh(`actions/workflows/${file}/runs?per_page=3`);
        if (!r.ok) {
          out[name] = { error: r.status === 404 ? 'Workflow not found in the repo yet. Push the latest code to GitHub.' : r.status === 401 || r.status === 403 ? (process.env.GITHUB_TOKEN ? 'GitHub refused the token. It needs “Actions: Read and write” permission for this repo.' : 'Connect GitHub (see the steps above) to see run status here.') : `GitHub answered ${r.status}.` };
          continue;
        }
        const j = await r.json();
        out[name] = { runs: (j.workflow_runs ?? []).map((w) => ({ id: w.id, number: w.run_number, status: w.status, conclusion: w.conclusion, at: w.created_at, url: w.html_url, by: w.event })) };
      }
      return NextResponse.json({ ok: true, connected: Boolean(process.env.GITHUB_TOKEN), repo: repo(), ...out });
    }

    if (b.action === 'run') {
      if (!process.env.GITHUB_TOKEN) return fail('GitHub isn’t connected yet. Follow the three steps on this page to add GITHUB_TOKEN.', 503);
      const name = b.workflow;
      if (!FILES[name]) return fail('Bad request.');
      const inputs = {};
      if (name === 'find-offers') {
        inputs.mode = ['pages', 'search', 'both'].includes(b.mode) ? b.mode : 'both';
        inputs.batch_size = b.batch === 'all' ? 'all' : String(Math.min(400, Math.max(1, Number(b.batch) || 25)));
      } else {
        inputs.batch_size = b.batch === 'all' ? '400' : String(Math.min(400, Math.max(1, Number(b.batch) || 40)));
      }
      const r = await gh(`actions/workflows/${FILES[name]}/dispatches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: process.env.GITHUB_BRANCH || 'main', inputs }),
      });
      if (r.status === 404) return fail('GitHub can’t find that workflow. Push the latest code to GitHub first.', 404);
      if (r.status === 401 || r.status === 403) return fail('GitHub refused the token. Make sure it has “Actions: Read and write” permission for this repo.', 403);
      if (!r.ok) return fail(`GitHub answered ${r.status}. Try again in a minute.`, 502);
      await logAdmin(adminDb(), name === 'find-offers' ? 'Started an offers check' : 'Started a price check', JSON.stringify(inputs));
      return NextResponse.json({ ok: true });
    }
    return fail('Bad request.');
  } catch (e) {
    return fail(e?.name === 'TimeoutError' ? 'GitHub took too long to answer. Try again.' : `Server error: ${e?.message || 'unknown'}`, 500);
  }
}
