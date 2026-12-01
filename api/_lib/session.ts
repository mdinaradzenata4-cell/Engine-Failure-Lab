// Signed session cookie (HMAC-SHA256 with Web Crypto). There is no database:
// the cookie itself holds the signed-in user (Google account id, email, name)
// and expires after 7 days. Needs AUTH_SECRET (at least 32 characters).

export interface SessionUser {
  sub: string; // Google account id
  email: string;
  name: string;
}

const COOKIE = 'efl_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();

export function authSecret(): string | null {
  const s = process.env.AUTH_SECRET?.trim();
  return s && s.length >= 32 ? s : null;
}

async function sign(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return Buffer.from(await crypto.subtle.sign('HMAC', key, encoder.encode(data))).toString('base64url');
}

function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readCookie(header: string, name: string): string | null {
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

const isHttps = (request: Request) => new URL(request.url).protocol === 'https:';

export async function createSessionCookie(user: SessionUser, request: Request): Promise<string> {
  const secret = authSecret();
  if (!secret) throw new Error('AUTH_SECRET is missing or shorter than 32 characters');
  const payload = Buffer.from(
    JSON.stringify({ sub: user.sub, email: user.email, name: user.name, exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS }),
  ).toString('base64url');
  const value = `${payload}.${await sign(payload, secret)}`;
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${isHttps(request) ? '; Secure' : ''}`;
}

export function clearSessionCookie(request: Request): string {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps(request) ? '; Secure' : ''}`;
}

/** The signed-in user, or null if there is no valid, unexpired session cookie. */
export async function getSessionUser(request: Request): Promise<SessionUser | null> {
  const secret = authSecret();
  if (!secret) return null;
  const raw = readCookie(request.headers.get('cookie') ?? '', COOKIE);
  if (!raw) return null;
  const [payload, signature] = raw.split('.');
  if (!payload || !signature || !sameString(await sign(payload, secret), signature)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof data.exp !== 'number' || data.exp < Date.now() / 1000) return null;
    if (typeof data.sub !== 'string' || typeof data.email !== 'string') return null;
    return { sub: data.sub, email: data.email, name: typeof data.name === 'string' ? data.name : '' };
  } catch {
    return null;
  }
}
