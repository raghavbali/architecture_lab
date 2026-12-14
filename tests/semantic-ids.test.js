import test from 'node:test';
import assert from 'node:assert/strict';
import {encode} from '../docs/lessons/semantic-ids/model.js';

test('semantic IDs encode residuals and distinguish coarse and fine changes',()=>{
  const example = encode([7,3.5]);
  assert.equal(example.id,'1, 2');
  assert.deepEqual(example.approximation,[7,3]);
  assert.equal(example.error,0.5);
  assert.equal(encode([7.5,3]).id,example.id);
  assert.equal(encode([8.5,3.5]).id,'1, 3');
  assert.equal(encode([5,3]).steps[0].code,0);
  assert.equal(encode([5.1,3]).steps[0].code,1);
});
