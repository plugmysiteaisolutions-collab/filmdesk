/** A backup is a file anyone can edit. Colors and fonts from it go straight into styles, so only the expected shapes get in. */
export function safeRecord(value: unknown, key = ''): boolean {
  if (key === 'colors') return !!value && typeof value === 'object' && Object.values(value).every((c) => typeof c === 'string' && /^(#[0-9a-fA-F]{6})?$/.test(c));
  if (key === 'font') return typeof value === 'string' && /^[a-z0-9-]{0,40}$/i.test(value);
  if (Array.isArray(value)) return value.every((v) => safeRecord(v));
  return !value || typeof value !== 'object' || Object.entries(value).every(([k, v]) => safeRecord(v, k));
}
