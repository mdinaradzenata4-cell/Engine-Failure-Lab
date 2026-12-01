// Google Sheets storage through a Google Apps Script web app (see apps-script/Code.gs).
// Env: SHEETS_WEBAPP_URL (the /exec URL) and SHEETS_SHARED_SECRET (same value as the
// script property SHARED_SECRET). The secret is only ever sent server to server.

export type SheetKind = 'survey' | 'feedback';
export type SheetsErrorCode = 'not_configured' | 'unavailable';

export class SheetsError extends Error {
  readonly code: SheetsErrorCode;
  constructor(code: SheetsErrorCode, detail?: string) {
    super(detail ?? code);
    this.code = code;
  }
}

function config(): { url: string; secret: string } {
  const url = process.env.SHEETS_WEBAPP_URL?.trim();
  const secret = process.env.SHEETS_SHARED_SECRET?.trim();
  if (!url || !secret) throw new SheetsError('not_configured');
  return { url, secret };
}

async function call(input: string, init: RequestInit): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    // Apps Script answers with a redirect to googleusercontent.com; fetch follows it.
    res = await fetch(input, { ...init, redirect: 'follow', signal: AbortSignal.timeout(15000) });
  } catch (err) {
    throw new SheetsError('unavailable', `network: ${(err as Error).message}`);
  }
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !data || data.ok !== true) {
    throw new SheetsError('unavailable', `HTTP ${res.status}: ${JSON.stringify(data)?.slice(0, 200)}`);
  }
  return data;
}

/** Append one row. Columns are created automatically from the keys. */
export async function appendRow(kind: SheetKind, row: Record<string, string>): Promise<void> {
  const { url, secret } = config();
  await call(url, {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret, kind, row }),
  });
}

/** All rows of one tab. The script never returns the email or name columns. */
export async function readRows(kind: SheetKind): Promise<Record<string, string>[]> {
  const { url, secret } = config();
  const data = await call(`${url}?kind=${kind}&secret=${encodeURIComponent(secret)}`, { method: 'GET' });
  return Array.isArray(data.rows) ? (data.rows as Record<string, string>[]) : [];
}
