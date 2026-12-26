import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

/** How long a video is, in seconds. 0 when it cannot be read. */
export const videoSeconds = (path: string) => promisify(execFile)('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], { timeout: 30_000 }).then((r) => Number(r.stdout) || 0, () => 0);
