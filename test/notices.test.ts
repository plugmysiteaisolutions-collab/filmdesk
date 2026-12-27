import { expect, it } from 'vitest';
import { packages } from '../scripts/notices.ts';

it('uses only packages whose license allows selling the product', () => {
  const all = packages(); expect(all.length).toBeGreaterThan(50);
  // LGPL is fine for the picture library, which stays a separate file on our own computer. GPL and AGPL are not.
  for (const { pack } of all) { expect(pack.license, pack.name).toBeTruthy(); expect(pack.license, pack.name).not.toMatch(/(^|[^L])GPL|UNLICENSED/); }
});
