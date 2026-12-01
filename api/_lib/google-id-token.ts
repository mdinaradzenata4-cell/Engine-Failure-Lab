// Verifies a Google ID token from the "Sign in with Google" button, without a
// library: the RS256 signature is checked against Google's public keys (JWKS),
// then the audience (our client id), issuer, expiry and verified email.
import type { SessionUser } from './session.js';

const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

type GoogleJwk = JsonWebKey & { kid?: string };
let jwksCache: { keys: GoogleJwk[]; until: number } | null = null;

async function googleKeys(): Promise<GoogleJwk[]> {
  if (jwksCache && jwksCache.until > Date.now()) return jwksCache.keys;
  const res = await fetch(JWKS_URL, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Google keys HTTP ${res.status}`);
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600);
  const body = (await res.json()) as { keys: GoogleJwk[] };
  jwksCache = { keys: body.keys, until: Date.now() + maxAge * 1000 };
  return body.keys;
}

const decodeJson = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;

/** Returns the user if the token is valid for this client id, otherwise null. Throws only if Google's keys cannot be fetched. */
export async function verifyGoogleIdToken(token: string, clientId: string): Promise<SessionUser | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = decodeJson(headerPart);
    payload = decodeJson(payloadPart);
  } catch {
    return null;
  }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

  const jwk = (await googleKeys()).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    Buffer.from(signaturePart, 'base64url'),
    new TextEncoder().encode(`${headerPart}.${payloadPart}`),
  );
  if (!valid) return null;

  const now = Date.now() / 1000;
  if (!ISSUERS.includes(String(payload.iss))) return null;
  if (payload.aud !== clientId) return null;
  if (typeof payload.exp !== 'number' || payload.exp < now - 60) return null;
  if (payload.email_verified !== true && payload.email_verified !== 'true') return null;
  if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
  return { sub: payload.sub, email: payload.email, name: typeof payload.name === 'string' ? payload.name : '' };
}
