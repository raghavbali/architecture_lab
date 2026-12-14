import assert from 'node:assert/strict';
import test from 'node:test';
import {route, pct} from '../docs/lessons/multi-task/play.js';

test('different routes can produce identical probabilities', () => {
  const result = route(.75,.25);
  assert.equal(result.clickMix,.5);
  assert.equal(result.orderMix,-.5);
  assert.equal(result.ctr,result.cvr);
  assert.equal(pct(result.ctr),'18.24%');
  assert.equal(pct(result.joint),'3.33%');
});

test('private order expert changes only the order mixture and downstream outputs', () => {
  const shared = route(.75,.25);
  const separate = route(.75,.25,true);
  assert.equal(separate.orderMix,-.625);
  assert.equal(shared.ctr,separate.ctr);
  assert.ok(shared.joint>separate.joint);
});

test('joint order probability respects the funnel for both routing choices', () => {
  for (const w of [0,.5,1]) for (const flag of [false,true]) {
    const {ctr,cvr,joint} = route(w,1-w,flag);
    assert.equal(joint,ctr*cvr);
    assert.ok(joint>=0 && joint<=ctr && joint<=cvr);
  }
});
