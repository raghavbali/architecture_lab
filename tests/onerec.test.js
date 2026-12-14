import test from 'node:test';
import assert from 'node:assert/strict';
import {session} from '../docs/lessons/onerec/play.js';

test('OneRec pair loss can improve before the preferred session leads',()=>{
  const base=session(0.30), updated=session();
  assert.equal(base.loss, Math.log(2));
  assert.equal(updated.ratio.toFixed(2),'1.91');
  assert.equal(updated.loss.toFixed(3),'0.421');
  assert.ok(updated.winner < updated.loser && updated.loss < base.loss);
  assert.equal(session(0.5).winner,session(0.5).loser);
});

test('OneRec scale acts on the log odds margin in either direction',()=>{
  assert.ok(session(0.1,2).loss > session(0.1,1).loss);
  assert.ok(session(0.8,2).loss < session(0.8,1).loss);
  assert.equal(session(0.3,2).loss, Math.log(2));
});
