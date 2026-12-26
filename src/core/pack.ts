/** Squeezes a plan into text short enough for a web address, and opens it again. Works in the browser and on the server. */
const run = async (data: Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream, max = Infinity) => {
  const parts: Uint8Array[] = []; let size = 0; const r = new Blob([data]).stream().pipeThrough(by as ReadableWritablePair<Uint8Array, Uint8Array<ArrayBuffer>>).getReader();
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((size += value.length) > max) { await r.cancel(); throw new Error('That link is too large.'); } parts.push(value); }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
};
export async function pack(data: unknown) { const b = await run(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('deflate-raw')); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); }
export async function unpack(text: string): Promise<unknown> { try { return JSON.parse(new TextDecoder().decode(await run(Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'), 400_000))); } catch { throw new Error('This link is not complete. Copy the whole link and try again.'); } }
