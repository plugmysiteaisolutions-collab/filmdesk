import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Two ways in, both signed with ACCESS_SECRET, which only the site's server knows. A pass comes from a PlugMySite
 * account (trial or paid). A code is one you make for someone who paid you.
 */
const sign = (text: string, secret: string) => createHmac('sha256', secret).update(text).digest('hex').slice(0, 16).toUpperCase();
export function makeCode(days: number, secret: string, now = Date.now()) {
  if (secret.length < 24) throw new Error('ACCESS_SECRET needs at least 24 characters.');
  if (!Number.isInteger(days) || days < 1 || days > 3660) throw new Error('Give a number of days from 1 to 3660.');
  const body = `${new Date(now + days * 864e5).toISOString().slice(0, 10).replaceAll('-', '')}-${randomBytes(4).toString('hex').toUpperCase()}`;
  return `FD-${body}-${sign(body, secret)}`;
}
/** When a code runs out, or 0 if it was not made by us or has run out. */
export function codeEnds(code: string, secret: string, now = Date.now()) {
  const m = /^FD-((\d{4})(\d\d)(\d\d)-[0-9A-F]{8})-([0-9A-F]{16})$/.exec(code.trim().toUpperCase()); if (!m || secret.length < 24) return 0;
  if (!timingSafeEqual(Buffer.from(m[5]!), Buffer.from(sign(m[1]!, secret)))) return 0;
  const ends = Date.UTC(Number(m[2]), Number(m[3]) - 1, Number(m[4]) + 1); return ends > now ? ends : 0;
}

/** A pass PlugMySite signed after an emailed code, or null if it is not ours, has run out, or is the older kind. */
export function readPass(pass: string, secret: string, now = Date.now()) {
  const m = /^FDP\.([A-Za-z0-9_-]{10,600})\.([A-Za-z0-9_-]{43})$/.exec(pass.trim()); if (!m || secret.length < 24) return null;
  if (!timingSafeEqual(Buffer.from(m[2]!), Buffer.from(createHmac('sha256', secret).update(m[1]!).digest('base64url')))) return null;
  try { const p = JSON.parse(Buffer.from(m[1]!, 'base64url').toString()) as { e?: unknown; exp?: unknown; k?: unknown; v?: unknown }; return p.v === 1 && typeof p.e === 'string' && typeof p.exp === 'number' && p.exp > now ? { until: p.exp, email: p.e, kind: p.k === 'paid' ? 'paid' as const : 'trial' as const } : null; } catch { return null; }
}
