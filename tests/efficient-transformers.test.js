import test from 'node:test';
import assert from 'node:assert/strict';
import {compute} from '../docs/lessons/efficient-transformers/index.js';

test('illustrated grouped-query decoder counts all layers and both cache streams', () => {
  const r = compute(2048,1,2);
  assert.equal(r.bytesPerToken,6144);
  assert.equal(r.mib,12);
  assert.equal(r.attention,25165824);
  assert.equal(r.feedForward,50331648);
});

test('head sharing shrinks state without removing query work', () => {
  const rows = [0,1,2,3].map(n=>compute(2048,n,2));
  assert.deepEqual(rows.map(r=>r.mib),[6,12,24,48]);
  assert.ok(rows.every(r=>r.attention===rows[0].attention));
});

test('doubling the prefix and doubling expert count affect different operations', () => {
  const base = compute(2048,1,2);
  const longer = compute(4096,1,2);
  const wider = compute(2048,1,4);
  assert.equal(longer.mib,base.mib*2);
  assert.equal(longer.attention,base.attention*2);
  assert.equal(longer.feedForward,base.feedForward);
  assert.equal(wider.attention,base.attention);
  assert.equal(wider.mib,base.mib);
  assert.equal(wider.feedForward,base.feedForward*2);
});
