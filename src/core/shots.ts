/** Builds a clear video description from a few choices, so nobody has to know how to write one. */
export const SHOTS = [
  { id: 'work', name: 'Someone at work', what: 'the job you do', line: (s: string, p: string) => `A skilled worker doing ${s} ${p}, hands and tools clearly visible, unhurried and confident` },
  { id: 'product', name: 'Product close-up', what: 'your product', line: (s: string, p: string) => `Extreme close-up of ${s} ${p}, fine texture and detail, one slow natural movement` },
  { id: 'happy', name: 'Happy customer', what: 'what they just got', line: (s: string, p: string) => `A customer ${p} seeing ${s} for the first time, a small genuine smile, not posed` },
  { id: 'reveal', name: 'Finished result', what: 'the finished job', line: (s: string, p: string) => `The camera reveals the finished ${s} ${p}, clean and complete, the moment before anyone touches it` },
  { id: 'arrive', name: 'Walking in', what: 'your place', line: (s: string, p: string) => `Point of view walking into ${s} ${p}, the door opening onto a warm, busy room` },
] as const;
export const CAMERAS = [['push', 'Moves closer', 'slow push in'], ['handheld', 'Handheld', 'gentle handheld movement, like a phone held by a person'], ['orbit', 'Circles around', 'smooth slow orbit around the subject'], ['still', 'Holds still', 'locked-off camera, only the subject moves']] as const;
export const LIGHTS = [['day', 'Daylight', 'soft natural daylight'], ['warm', 'Warm evening', 'warm golden evening light'], ['bright', 'Bright and clean', 'bright, even, clean light'], ['moody', 'Dramatic', 'low dramatic light with deep shadows']] as const;
export type Shot = { shot: string; subject: string; place: string; camera: string; light: string };

export function shotPrompt(x: Shot) {
  const tidy = (t: string) => t.replace(/\s+/g, ' ').trim().replace(/[.]+$/, ''), shot = SHOTS.find((s) => s.id === x.shot) ?? SHOTS[0];
  if (!tidy(x.subject)) return '';
  const camera = CAMERAS.find((c) => c[0] === x.camera) ?? CAMERAS[0], light = LIGHTS.find((l) => l[0] === x.light) ?? LIGHTS[0];
  return `${shot.line(tidy(x.subject), tidy(x.place))}. Camera: ${camera[2]}. Light: ${light[2]}. Realistic footage, shallow depth of field, no on-screen text, no logos.`.replace(/ +([,.])/g, '$1').replace(/ {2,}/g, ' ');
}
