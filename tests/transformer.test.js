import test from 'node:test';
import assert from 'node:assert/strict';
import {attend, pair} from '../docs/lessons/transformer/play.js';

test('the worked example scales dot products and normalizes across source tokens', () => {
  const {query, scores, weights, output} = attend();
  assert.deepEqual(query, [2,0]);
  assert.equal(pair(scores), '[0.000, 1.414]');
  assert.equal(pair(weights), '[0.196, 0.804]');
  assert.equal(pair(output), '[0.804, 0.196]');
  assert.ok(Math.abs(weights[0] + weights[1] - 1) < 1e-12);
});

test('changing a value changes the retrieved vector but leaves matching weights alone', () => {
  const changed = attend(2,2);
  assert.deepEqual(changed.weights, attend().weights);
  assert.equal(changed.output[0], 2*attend().output[0]);
  assert.deepEqual(attend(1,2).output,[1,0.5]);
  assert.deepEqual(attend(0).weights, attend().weights.reverse());
});
