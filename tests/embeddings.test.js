import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../docs/lessons/embeddings/index.js';

test('tea beats dumplings by dot product but loses by cosine', () => {
  const tea = compare(2,60);
  assert.ok(Math.abs(tea.affinity - 1) < 1e-10);
  assert.ok(Math.abs(tea.similarity - 0.5) < 1e-10);
});

test('scaling a candidate preserves angle while changing affinity', () => {
  const small = compare(1,60), large = compare(2,60);
  assert.equal(large.similarity,small.similarity);
  assert.equal(large.affinity,2 * small.affinity);
});
