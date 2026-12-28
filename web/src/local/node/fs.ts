import { files } from '../files.ts';

export const mkdirSync = () => undefined;
export const writeFileSync = (path: string, body: Uint8Array<ArrayBuffer> | Blob) => files.put(path, body instanceof Blob ? body : new Blob([body]));
export const rmSync = (path: string) => files.drop(path);
