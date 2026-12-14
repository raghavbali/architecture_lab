import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults, retrieve} from '../docs/lessons/two-tower/play.js';

test('two-tower walkthrough sums matching coordinates before taking top K', () => {
  const result = retrieve(defaults.spice, defaults.k);
  assert.deepEqual(result.ranked.map(d => d.score.toFixed(2)), ['0.82', '0.60', '0.28']);
  assert.deepEqual(result.shortlist.map(d => d.name), ['Chili noodles', 'Rice bowl']);
});

test('two-tower query changes retrieval without changing stored dish vectors', () => {
  const spicy = retrieve(0.8, 2);
  const fresh = retrieve(0.2, 2);
  assert.deepEqual(fresh.shortlist.map(d => d.name), ['Garden salad', 'Rice bowl']);
  const vectors = result => Object.fromEntries(result.ranked.map(d => [d.name, d.embedding]));
  assert.deepEqual(vectors(spicy), vectors(fresh));
});

test('two-tower K controls truncation and equal scores retain catalog order', () => {
  const small = retrieve(0.5, 1);
  const full = retrieve(0.5, 3);
  assert.deepEqual(small.ranked, full.ranked);
  assert.deepEqual(small.shortlist, full.shortlist.slice(0, 1));
  assert.deepEqual(full.shortlist.map(d => d.name), ['Rice bowl', 'Chili noodles', 'Garden salad']);
  assert.equal(full.ranked[1].score, full.ranked[2].score);
});
