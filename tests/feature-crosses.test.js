import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,compare,fmt,pct} from '../docs/lessons/feature-crosses/play.js';

test('loyalty example keeps the four mechanisms separate',()=>{
  const r=compare(...defaults);
  assert.deepEqual([r.wide,r.fm,r.cin],[2,2,0.5]);
  assert.equal(pct(r.attention[2]),'23.3%');
  assert.equal(fmt(r.context),'0.88');
});
test('zero eligibility removes a triple but preserves one FM pair and attention mass',()=>{
  const r=compare(0.5,0);
  assert.deepEqual([r.wide,r.fm,r.cin],[0,0.5,0]);
  assert.ok(r.attention[1]>0);
  assert.ok(Math.abs(r.attention.reduce((sum,v)=>sum+v,0)-1)<1e-12);
});
test('equal keys give a uniform attention row',()=>{
  assert.deepEqual(compare(1,1).attention,[1/3,1/3,1/3]);
});
