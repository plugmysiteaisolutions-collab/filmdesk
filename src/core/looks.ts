/** immersive is 3D with a camera that never stops, and pieces that leave the picture. */
export const LOOKS = ['immersive', '3d', 'motion'] as const;
export type Look = (typeof LOOKS)[number];
