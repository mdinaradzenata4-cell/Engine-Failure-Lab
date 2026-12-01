// /api/survey  (sign-in required)
//   POST { answers..., consent: true, includeEmail?: boolean, test?: boolean } -> saves one row in the Google Sheet
//   GET  -> counts of the multiple-choice answers only (no emails, names or written answers),
//           test rows excluded, cached for 5 minutes.
// Saved columns: time, test, the answers, consent, and the email ONLY if includeEmail is true
// (the course guide asks for "time, optional email, answers and a separate consent").
import { getSessionUser } from './_lib/session.js';
import { appendRow, readRows, SheetsError } from './_lib/sheets.js';
import { json, readJson } from './_lib/http.js';
import { CHOICE_QUESTIONS, CHOICES, TEXTS, type TextQuestion } from '../shared/survey.js';

const CACHE_MS = 5 * 60 * 1000;
let cache: { at: number; body: unknown } | null = null;

export async function POST(request: Request): Promise<Response> {
  const user = await getSessionUser(request);
  if (!user) return json({ error: 'unauthenticated' }, 401);
  const body = await readJson(request);
  if (!body || body.consent !== true) return json({ error: 'invalid_request' }, 400);

  const row: Record<string, string> = { time: new Date().toISOString(), test: body.test === true ? 'yes' : '' };
  for (const q of CHOICE_QUESTIONS) {
    const v = body[q];
    if (typeof v !== 'string' || !(CHOICES[q] as readonly string[]).includes(v)) return json({ error: 'invalid_request' }, 400);
    row[q] = v;
  }
  for (const q of Object.keys(TEXTS) as TextQuestion[]) {
    const v = body[q] ?? '';
    if (typeof v !== 'string' || v.trim().length > TEXTS[q]) return json({ error: 'invalid_request' }, 400);
    row[q] = v.trim();
  }
  row.consent = 'yes';
  row.email = body.includeEmail === true ? user.email : '';

  try {
    await appendRow('survey', row);
    cache = null; // the counts change
    return json({ ok: true });
  } catch (err) {
    const code = err instanceof SheetsError ? err.code : 'unavailable';
    console.error('[api/survey] save failed:', (err as Error).message);
    return json({ error: code }, 503);
  }
}

export async function GET(request: Request): Promise<Response> {
  if (!(await getSessionUser(request))) return json({ error: 'unauthenticated' }, 401);
  if (cache && Date.now() - cache.at < CACHE_MS) return json(cache.body);
  try {
    const rows = (await readRows('survey')).filter((r) => r.test !== 'yes');
    const counts = Object.fromEntries(
      CHOICE_QUESTIONS.map((q) => [q, Object.fromEntries(CHOICES[q].map((c) => [c, rows.filter((r) => r[q] === c).length]))]),
    );
    const body = { n: rows.length, counts, updated: new Date().toISOString() };
    cache = { at: Date.now(), body };
    return json(body);
  } catch (err) {
    const code = err instanceof SheetsError ? err.code : 'unavailable';
    console.error('[api/survey] read failed:', (err as Error).message);
    return json({ error: code }, 503);
  }
}
