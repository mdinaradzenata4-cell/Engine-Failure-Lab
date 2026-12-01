// /api/auth
//   GET    -> { clientId, user }   (clientId is public; user is null when signed out)
//   POST   { credential }          -> verifies the Google ID token, sets the session cookie
//   DELETE                         -> signs out (clears the cookie)
// Env: AUTH_GOOGLE_ID (OAuth client id), AUTH_SECRET (>= 32 random characters).
import { authSecret, clearSessionCookie, createSessionCookie, getSessionUser } from './_lib/session.js';
import { verifyGoogleIdToken } from './_lib/google-id-token.js';
import { json, readJson } from './_lib/http.js';

const clientId = () => process.env.AUTH_GOOGLE_ID?.trim() || null;

export async function GET(request: Request): Promise<Response> {
  const user = await getSessionUser(request);
  return json({ clientId: clientId(), user: user ? { email: user.email, name: user.name } : null });
}

export async function POST(request: Request): Promise<Response> {
  const id = clientId();
  if (!id || !authSecret()) return json({ error: 'not_configured' }, 503);
  const body = await readJson(request);
  const credential = body?.credential;
  if (typeof credential !== 'string' || credential.length > 4096) return json({ error: 'invalid_request' }, 400);
  try {
    const user = await verifyGoogleIdToken(credential, id);
    if (!user) return json({ error: 'invalid_token' }, 401);
    const cookie = await createSessionCookie(user, request);
    return json({ user: { email: user.email, name: user.name } }, 200, { 'set-cookie': cookie });
  } catch (err) {
    console.error('[api/auth] could not verify the token:', (err as Error).message);
    return json({ error: 'unavailable' }, 503);
  }
}

export function DELETE(request: Request): Response {
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie(request) });
}
