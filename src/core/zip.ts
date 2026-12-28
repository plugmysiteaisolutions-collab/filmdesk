/** Packs files into one .zip without squeezing them. Pictures and videos are small already, so nothing is lost. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zip(files: { name: string; body: Uint8Array | string }[]): Uint8Array<ArrayBuffer> {
  const text = new TextEncoder(), out: Uint8Array[] = [], list: Uint8Array[] = []; let at = 0;
  for (const f of files) {
    const name = text.encode(f.name), body = typeof f.body === 'string' ? text.encode(f.body) : f.body, sum = crc(body);
    // Names are UTF-8 (0x800), and the date is 1 January 1980 so the same files always give the same archive.
    const head = (long: boolean) => { const h = new DataView(new ArrayBuffer(long ? 46 : 30)); let o = 0; const two = (v: number) => { h.setUint16(o, v, true); o += 2; }, four = (v: number) => { h.setUint32(o, v, true); o += 4; }; four(long ? 0x02014b50 : 0x04034b50); if (long) two(20); two(20); two(0x800); two(0); two(0); two(33); four(sum); four(body.length); four(body.length); two(name.length); two(0); if (long) { two(0); two(0); two(0); four(0); four(at); } return new Uint8Array(h.buffer); };
    list.push(head(true), name); const top = head(false); out.push(top, name, body); at += top.length + name.length + body.length;
  }
  const size = list.reduce((n, x) => n + x.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  const parts = [...out, ...list, new Uint8Array(end.buffer)], all = new Uint8Array(parts.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of parts) { all.set(x, o); o += x.length; } return all;
}
