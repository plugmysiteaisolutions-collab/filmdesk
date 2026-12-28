import { expect, test } from 'vitest';
import { ReviewsAsk } from '../src/core/reviews.ts';

const ask = { reviews: [{ text: 'They came the same day and fixed it.', name: 'Test T.', from: 'google', line: 'They came the same day and fixed it.', mayUse: true }], start: '2027-01-04' };
test('review videos can be asked for in 4K, and older requests still work', () => {
  expect(ReviewsAsk.parse(ask).quality).toBe('final');
  expect(ReviewsAsk.parse({ ...ask, quality: '4k' }).quality).toBe('4k');
  expect(() => ReviewsAsk.parse({ ...ask, quality: 'storyboard' })).toThrow();
});
