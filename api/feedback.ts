// POST /api/feedback  (sign-in required)
// Body: { engineId: 1..100, useful: "yes" | "no", comment?: string (<= 500), test?: boolean }
// Saved columns: time, test, engine_id, useful, comment. No name or email is saved.
import { getSessionUser } from './_lib/session.js';
import { appendRow, SheetsError } from './_lib/sheets.js';
import { json, readJson } from './_lib/http.js';

export async function POST(request: Request): Promise<Response> {
  if (!(await getSessionUser(request))) return json({ error: 'unauthenticated' }, 401);
  const body = await readJson(request);
  const engineId = Number(body?.engineId);
  const useful = body?.useful;
  const comment = body?.comment ?? '';
  if (!Number.isInteger(engineId) || engineId < 1 || engineId > 100) return json({ error: 'invalid_request' }, 400);
  if (useful !== 'yes' && useful !== 'no') return json({ error: 'invalid_request' }, 400);
  if (typeof comment !== 'string' || comment.trim().length > 500) return json({ error: 'invalid_request' }, 400);

  try {
    await appendRow('feedback', {
      time: new Date().toISOString(),
      test: body?.test === true ? 'yes' : '',
      engine_id: String(engineId),
      useful,
      comment: comment.trim(),
    });
    return json({ ok: true });
  } catch (err) {
    const code = err instanceof SheetsError ? err.code : 'unavailable';
    console.error('[api/feedback] save failed:', (err as Error).message);
    return json({ error: code }, 503);
  }
}
