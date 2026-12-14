import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../docs/lessons/retrieval-models/index.js';

test('three worked scores use separate representations', () => {
  const row = compare(0.5,60,0.9);
  assert.equal(row.graphScore,0.25);
  assert.ok(Math.abs(row.cosine-0.5)<1e-10);
  assert.deepEqual(row.maxima,[0.8,0.9]);
  assert.equal(row.late.toFixed(2),'1.70');
});
test('late interaction plateaus after the best match changes', () => {
  assert.equal(compare(0.5,60,0).late,1);
  assert.equal(compare(0.5,60,0.2).late,1);
  assert.ok(Math.abs(compare(0,0,1).graphScore-0.16)<1e-10);
});
