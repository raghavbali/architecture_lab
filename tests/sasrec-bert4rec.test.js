import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../docs/lessons/sasrec-bert4rec/play.js';

test('rice is absent from the inputs and only reconstruction sees soup', () => {
  const rows = compare();
  assert.ok(rows.every(row => !row.tokens.includes('Rice')));
  assert.deepEqual(rows.map(row=>row.tokens.includes('Soup')), [false,true,false]);
  assert.deepEqual(rows.map(row=>row.score), [-1,0.25,-2/3]);
  assert.deepEqual(rows.map(row=>row.winner), ['Cake','Rice','Cake']);
});

test('edits after the cutoff cannot change either serving score', () => {
  const [sas, ,bert] = compare();
  for (let x=-4; x<=4; x+=0.5) {
    const rows = compare(x);
    assert.deepEqual(rows[0],sas);
    assert.deepEqual(rows[2],bert);
    assert.equal(rows[1].winner, x>2?'Rice':x===2?'Tie':'Cake');
  }
});
