/** Paths for the pieces that fly out of the picture: start x and y, end x and y (1 is the window's edge), size, start time, and how long they take. */
export type Flight = [number, number, number, number, number, number, number];
const PATHS: Array<[number, number, number, number]> = [[0.3, 0.2, 1.5, -1.3], [-0.2, 0.3, -1.6, -1], [0.1, -0.2, 0.7, -1.9], [-0.4, 0.1, -1.7, 0.1], [0.4, 0.3, 1.7, 0], [0, 0.1, -0.8, -1.9]];
export function flights(scene: number, seconds: number): Flight[] {
  const n = Math.max(2, Math.min(4, Math.round(seconds / 1.5)));
  return Array.from({ length: n }, (_, k) => { const [a, b, c, d] = PATHS[(scene * 2 + k) % PATHS.length]!; return [a, b, c, d, 0.11 + ((scene + k * 2) % 3) * 0.045, 0.25 + (k * (seconds - 1.7)) / Math.max(1, n - 1), 1.35]; });
}
/** The moment each piece passes the viewer, for the sound. */
export const passes = (scene: number, seconds: number) => flights(scene, seconds).map(([, , x, , , at, take]) => ({ at: at + take * 0.86, side: Math.sign(x) * 0.8 }));
