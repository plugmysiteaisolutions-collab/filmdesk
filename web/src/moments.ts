/** Where in each film its still picture comes from, in seconds. A clip starts there, so it carries on from the picture instead of jumping. Measured by matching the two. */
const OTHER: Record<string, number> = { app: 2.2, count: 2.9, grow: 1.25, sketch: 1.5, wall: 9.3, glitch: 0.95, fisheye: 0.9, mirror: 1.6, screens: 1.6, posts: 1.7, flash: 2.75, swing: 0.7, pull: 3.6, circle: 4.6, security: 5.2, homes: 11.1, software: 7.5, coach: 4.5, food: 10.2, garden: 11.7, advice: 5.1, trades: 5.1, shop: 10.1, podcast: 4.7, clinic: 5.5, travel: 4.2, 'gold-serif': 3.9, report: 4.4, 'neon-lines': 5.4, 'window-desk': 4.4, 'word-pop': 4.4, 'flash-cards': 4, 'orange-serif': 4.6 };
export const momentOf = (id: string) => OTHER[id] ?? 4.9;
export const fromStill = (url: string) => { const id = /^\/films\/light\/(?:niche|design|way)\/([\w-]+)\.mp4$/.exec(url)?.[1]; return id ? `${url}#t=${momentOf(id)}` : url; };

/** The films that glide past under the headline: every kind of business, with a caption design between each.. */
export const ROW = ['for-shop', 'design-salon', 'for-software', 'for-garden', 'design-grid-paper', 'for-podcast', 'for-homes', 'design-yellow-tape', 'for-food', 'design-cobalt-words', 'for-coach', 'design-big-numbers', 'for-travel', 'for-trades', 'design-roundup', 'for-security', 'design-home-tour', 'for-clinic', 'design-orange-serif', 'for-advice'];
