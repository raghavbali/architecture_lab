import test from 'node:test';
import assert from 'node:assert/strict';
import {interest, pair, percent} from '../docs/lessons/din-dien/play.js';

test('meal target produces unnormalized DIN evidence and two gated writes', () => {
  const s = interest();
  assert.deepEqual(s.pooled,[2,0]);
  assert.deepEqual(s.attention,[0.75,0.25]);
  assert.equal(pair(s.first),'[0.480, 0.000]');
  assert.equal(pair(s.evolved),'[0.384, 0.160]');
  assert.equal(percent(s.din),'83.2%');
  assert.equal(percent(s.dien),'49.6%');
});
test('drink target favors the second event, while a closed gate freezes DIEN alone', () => {
  assert.deepEqual(interest(0).pooled,[0,2]);
  assert.equal(pair(interest(0).evolved),'[0.064, 0.480]');
  assert.deepEqual(interest(0.5,0).evolved,[0,0]);
  assert.equal(interest(0.5,0).din,interest(0.5).din);
  const [a,b] = interest(0.5).evolved;
  assert.ok(a < b);
});
