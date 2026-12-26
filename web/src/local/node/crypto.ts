/** The few parts of Node's crypto that the studio uses, for the copy that runs in a browser. */
class Bytes extends Uint8Array {
  override toString(kind?: string) { return kind === 'hex' ? Array.from(this, (b) => b.toString(16).padStart(2, '0')).join('') : btoa(String.fromCharCode(...this)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); }
}
export const randomUUID = () => crypto.randomUUID();
export const randomBytes = (n: number) => crypto.getRandomValues(new Bytes(n));
