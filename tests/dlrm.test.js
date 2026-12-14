import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,predict,vec,pct} from '../docs/lessons/dlrm/play.js';
test('DLRM joins three distinct pairs with the processed dense features',()=>{
  const r=predict(...defaults);
  assert.equal(vec([...r.dense,...r.pairs]),'[0.60, 0.40, 0.60, 0.56, 0.80]');
  assert.ok(Math.abs(r.logit-0.56)<1e-12);
  assert.equal(pct(r.probability),'63.6%');
});
test('equal dense coordinates keep the item dot product fixed',()=>{
  const a=predict(0.5,0),b=predict(0.5,1);
  assert.deepEqual(a.pairs.slice(0,2),b.pairs.slice(0,2));
  assert.ok(a.probability<b.probability);
});
test('dense bypass works below the hidden activation threshold',()=>{
  const a=predict(0,0),b=predict(0.25,0);
  assert.equal(a.hidden,0);
  assert.equal(b.hidden,0);
  assert.ok(a.logit<b.logit);
});
