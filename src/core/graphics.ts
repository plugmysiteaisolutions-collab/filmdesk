/**
 * Moving graphics that sit on real footage. Each one is a line on the scene, `card: kind | words | words`, so it is saved,
 * copied and translated like any other words. How they look and move is in `src/render/graphics.ts`.
 */
export const CARD = 'card: ';
export const GRAPHICS = [
  { id: 'prompt', name: 'Typed request', use: 'A small window where a request types itself, then the answer appears.', fields: ['What is typed', 'The answer'] },
  { id: 'points', name: 'Checklist', use: 'Up to four points, ticked off one by one.', fields: ['Title', 'Point 1', 'Point 2', 'Point 3', 'Point 4'] },
  { id: 'spec', name: 'Details', use: 'A card of facts. Write each as Name = value.', fields: ['Title', 'Detail 1', 'Detail 2', 'Detail 3', 'Detail 4'] },
  { id: 'tag', name: 'Price tag', use: 'A tag that swings in on a string.', fields: ['Price', 'Small words'] },
  { id: 'count', name: 'Number', use: 'A tile that flips to a number.', fields: ['Number', 'Words'] },
  { id: 'photos', name: 'Photo prints', use: 'Prints dropped on the picture, with handwriting.', fields: ['Handwriting'] },
  { id: 'pin', name: 'Place', use: 'A map pin with the name of a place.', fields: ['Place', 'Small words'] },
  { id: 'chat', name: 'Messages', use: 'Messages that arrive one after another.', fields: ['They write', 'You answer', 'They write again'] },
  { id: 'slot', name: 'Appointment', use: 'A day and a time that gets picked.', fields: ['Day', 'Time', 'When it is booked'] },
  { id: 'wave', name: 'Sound wave', use: 'An episode card with a moving sound wave.', fields: ['Show', 'Episode'] },
  { id: 'window', name: 'Color frame', use: 'Your color around the picture, with a handwritten sticker. The caption sits under it.', fields: ['Sticker'] },
] as const;
export type GraphicId = (typeof GRAPHICS)[number]['id'];
export type Graphic = { kind: GraphicId; words: string[] };
export const graphicOf = (id: string) => GRAPHICS.find((g) => g.id === id);
/** 160 letters is the most one line on a scene can hold. */
export const cardLine = (g: Graphic) => `${CARD}${g.kind} | ${g.words.map((w) => w.replaceAll('|', '/').trim()).join(' | ')}`.slice(0, 160).trim();
export function readCard(items: string[]): Graphic | null {
  const [kind = '', ...words] = items.find((x) => x.startsWith(CARD))?.slice(CARD.length).split('|').map((x) => x.trim()) ?? [], g = graphicOf(kind); return g ? { kind: g.id, words } : null;
}
/** The same items with other words on the graphic. */
export const withCard = (items: string[], g: Graphic | null) => [...items.filter((x) => !x.startsWith(CARD)), ...(g ? [cardLine(g)] : [])];
