/**
 * The AI video models a customer can choose, and what each second costs in credits. One credit is about five cents of video at the
 * list prices read on 28 December 2026. The server that holds the credits sends its own list, and that one wins.
 */
export type Model = { id: string; name: string; use: string; credits: number; /** Lengths it can make. */ seconds: number[] };
export const MODELS: Model[] = [
  { id: 'veo-lite', name: 'Veo 3.1 Lite', use: 'Quick and cheap. Try an idea with it first.', credits: 1, seconds: [4, 6, 8] },
  { id: 'veo-fast', name: 'Veo 3.1 Fast', use: 'A good everyday choice for ads.', credits: 2, seconds: [4, 6, 8] },
  { id: 'kling', name: 'Kling 4.0', use: 'People and hands that move naturally.', credits: 4, seconds: [5, 10] },
  { id: 'veo', name: 'Veo 3.1', use: 'The sharpest picture. For the final version.', credits: 5, seconds: [4, 6, 8] },
];
/** What the $149 pack includes. */
export const INCLUDED = 400;
export const PER_CREDIT = 0.05;
/** The shortest length this model makes that covers a shot. */
export const lengthFor = (m: Model, shot: number) => m.seconds.find((s) => s >= shot) ?? m.seconds.at(-1)!;
export const costOf = (m: Model, shots: number[]) => shots.reduce((n, s) => n + lengthFor(m, s) * m.credits, 0);
