import { expect, test } from 'vitest';
import { draftPlan } from '../src/core/draft.ts';
import { exampleResults } from '../src/core/example.ts';
import { INDUSTRIES } from '../src/core/industries.ts';
import { Brand } from '../src/core/schema.ts';

test('the example report has something to fix, something to repeat, and adds up', () => {
  const r = exampleResults('2026-12-28');
  expect(r.totals.views).toBe(r.posts.reduce((n, p) => n + p.latest!.views, 0));
  expect(r.findings.map((f) => f.kind)).toEqual(expect.arrayContaining(['fix', 'next']));
  expect(r.findings.some((f) => f.kind === 'data')).toBe(false);
  expect(r.posts.every((p) => p.date <= '2026-12-28')).toBe(true);
});

test('a plan can be suggested for every trade before anyone has given a name', () => {
  for (const { id } of INDUSTRIES) {
    const plan = draftPlan(Brand.parse({ name: 'this business', industry: id }), { start: '2026-12-28', weeks: 4, perWeek: 3, channels: ['instagram', 'facebook', 'google'] });
    expect(plan).toHaveLength(12);
    for (const x of plan) expect(x.title).not.toMatch(/[*{}]/);
  }
});
