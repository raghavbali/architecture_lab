import test from 'node:test';
import assert from 'node:assert/strict';
import {compute} from '../docs/lessons/bandits/index.js';
test('one additional non-order reverses the optimistic decision',()=>{
  const x=compute(0.4,4,-0.5);
  assert.equal(x.dosa.toFixed(3),'0.379');
  assert.ok(x.dosa>x.ramen && compute(0.4,5,-0.5).dosa<x.ramen);
});
test('posterior samples vary independently of the UCB bonus',()=>{
  const x=compute(0.4,4,-0.5), y=compute(0.4,4,0.5);
  assert.equal(x.dosa,y.dosa);
  assert.ok(x.sample<0.3 && y.sample>0.3);
  assert.equal(x.sample,compute(0,4,-0.5).sample);
});
