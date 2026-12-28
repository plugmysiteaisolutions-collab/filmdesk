/** Our own clips, in seconds. */
export const CLIP = 4;
/** A clip slows down to half its speed before it would have to start again. */
export const SLOWEST = 0.5;
export const speedFor = (seconds: number, from: number, run: number): number | undefined => (run - from > 0 && seconds > run - from + 0.05 ? Math.max(SLOWEST, Math.floor(((run - from) / seconds) * 1000) / 1000) : undefined);
