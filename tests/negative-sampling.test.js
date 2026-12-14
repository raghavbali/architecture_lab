import test from 'node:test';
import assert from 'node:assert/strict';
import {sample} from '../docs/lessons/negative-sampling/index.js';

test('uniform sampler adds the same constant to both logits', () => {
  const row = sample(2,0.5);
  assert.equal(row.raw,row.corrected);
});
test('correction can reverse the training logits without changing serving', () => {
  const row = sample(2,0.8);
  assert.ok(row.positive < row.negative);
  assert.equal(row.corrected.toFixed(2),'0.40');
  assert.equal(row.loss.toFixed(2),'0.90');
  assert.equal(row.raw,sample(2,0.2).raw);
});
