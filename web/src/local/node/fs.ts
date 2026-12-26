import { files } from '../files.ts';

export const mkdirSync = () => undefined;
export const writeFileSync = (path: string, body: Uint8Array<ArrayBuffer>) => files.put(path, new Blob([body]));
export const rmSync = (path: string) => files.drop(path);
