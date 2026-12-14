import {test} from 'node:test';
import assert from 'node:assert/strict';
import {predict, defaults, pair, percent} from '../docs/lessons/dcn/play.js';

test('DCN offer follows both branches through the sigmoid', () => {
  const r = predict(...defaults);
  assert.equal(r.scale, 0.4);
  assert.equal(pair(r.product), '[0.32, 0.16]');
  assert.equal(pair(r.crossed), '[1.12, 0.56]');
  assert.ok(Math.abs(r.logit - 0.88) < 1e-12);
  assert.equal(percent(r.probability), '70.7%');
});

test('zero cross weight retains the residual and leaves the deep branch intact', () => {
  const r = predict(0.8, 0.4, 0);
  assert.deepEqual(r.crossed, [0.8, 0.4]);
  assert.equal(r.deep, predict(0.8, 0.4, 1).deep);
  assert.equal(predict(0.8, 0.3, 1).deep, 0);
});

test('a negative shared weight suppresses both coordinates', () => {
  const r = predict(0.8, 1, -1);
  assert.deepEqual(r.crossed, [0, 0]);
  assert.equal(r.deep, 0.7);
});
