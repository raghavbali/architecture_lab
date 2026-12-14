import test from 'node:test';
import assert from 'node:assert/strict';
import {trace} from '../docs/lessons/sequence-models/play.js';

const near = (x,y) => assert.ok(Math.abs(x-y)<1e-10);
test('three clicks give three next-item keys and four BST keys with the offer',()=>{
  const result = trace();
  assert.deepEqual(result.states,[0.4,0.4,0]);
  assert.deepEqual(result.bst.weights,[1/15,2/15,4/15,8/15]);
  near(result.click,0.5);
  assert.deepEqual(result.ti.weights,[1/7,2/7,4/7]);
  near(result.ti.output,0.4/7);
});
test('only interval-aware attention saturates at the cap when pauses grow',()=>{
  assert.equal(trace(2).h,trace().h);
  assert.notEqual(trace(2).ti.output,trace().ti.output);
  assert.deepEqual(trace(3).ti,trace(6).ti);
  assert.notEqual(trace(3).click,trace(6).click);
});
test('changing the GRU gate affects only the recurrent score',()=>{
  assert.equal(trace(1,1).h,-0.4);
  assert.equal(trace(1,0).h,0);
  assert.equal(trace(1,0).click,trace().click);
  assert.deepEqual(trace(1,1).ti,trace().ti);
});
