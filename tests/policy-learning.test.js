import test from 'node:test';
import assert from 'node:assert/strict';
import {compute} from '../docs/lessons/policy-learning/index.js';

const near = (x,y)=>assert.ok(Math.abs(x-y)<1e-10);
test('guide example separates bootstrapping, policy gradient, clipping and preference loss',()=>{
  const r = compute();
  near(r.target,0.72);
  near(r.gradient,0.25);
  near(r.raw,0.75);
  near(r.surrogate,0.6);
  near(r.margin,Math.log(3));
  near(r.loss,-Math.log(0.75));
});
test('negative advantages clip the lower ratio and leave preference unchanged',()=>{
  const r = compute(0);
  near(r.gradient,-0.2);
  near(r.surrogate,-0.6);
  near(compute(0,0.25).surrogate,-0.32);
  near(r.loss,compute().loss);
  near(r.target,compute().target);
});
test('revising a next-state estimate changes only the DQN target',()=>{
  const r = compute(1,0.75,0);
  near(r.target,0);
  near(r.observed,compute().observed);
  near(r.surrogate,compute().surrogate);
  near(r.loss,compute().loss);
});
