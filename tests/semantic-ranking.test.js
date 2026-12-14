import assert from 'node:assert/strict';
import test from 'node:test';
import {rank} from '../docs/lessons/semantic-ranking/play.js';

test('semantic ranking sums paired rows and scores a cold candidate', () => {
  const {vector,semantic,bowl} = rank(.75,0);
  assert.deepEqual(vector,[.9,.4]);
  assert.ok(Math.abs(semantic-.775)<1e-9 && Math.abs(bowl-.575)<1e-9);
});
test('a bowl bonus can tie or reverse the ranking without changing the noodle score', () => {
  const tie = rank(.75,.2);
  assert.ok(Math.abs(tie.semantic-tie.bowl)<1e-9);
  assert.ok(rank(.75,.25).bowl>tie.semantic);
  assert.equal(rank(.75,.25).semantic,tie.semantic);
  assert.ok(rank(0,0).bowl>rank(0,0).semantic);
});
