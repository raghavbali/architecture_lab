import test from 'node:test';
import assert from 'node:assert/strict';
import {book, initial, quantize} from '../docs/lessons/quantization/play.js';

test('VQ dish maps to the third vector with a signed residual', () => {
  assert.deepEqual(quantize(initial), {
    code: 3, vector: [2, 6], residual: [1, -0.5], error: 1.25,
    distances: [13.25, 21.25, 1.25, 9.25], tied: false
  });
});

test('VQ keeps the first row at a boundary and switches beyond it', () => {
  assert.equal(quantize([4, 5.5]).code, 3);
  assert.equal(quantize([4, 5.5]).tied, true);
  assert.equal(quantize([4.5, 5.5]).code, 4);
  assert.equal(quantize([4, 4]).code, 1);
});

test('VQ maps each codebook entry to itself without distortion', () => {
  book.forEach((v,i) => {
    assert.equal(quantize(v).code, i + 1);
    assert.equal(quantize(v).error, 0);
  });
});
