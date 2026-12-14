import test from 'node:test';
import assert from 'node:assert/strict';
import {compute} from '../docs/lessons/hstu/index.js';
test('pointwise pooling grows with copies before layer normalization',()=>{
  const one=compute(1,0,0.5), three=compute(3,0,0.5);
  assert.equal(three.pooled.toFixed(3),'2.193');
  assert.equal(three.pooled,3*one.pooled);
  assert.ok(Math.abs(three.output-one.output)<0.0001);
});
test('negative weights, zero gate and zero variance are distinct',()=>{
  assert.ok(compute(3,-2,1).output<0);
  assert.equal(compute(3,0,0).output,0);
  assert.equal(compute(3,-1,1).output,0);
});
