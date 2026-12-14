import test from 'node:test';
import assert from 'node:assert/strict';
import {decode, calculation} from '../docs/lessons/tiger/play.js';

test('TIGER example retains a lower-ranked prefix to retrieve chili noodles', () => {
  const full = decode();
  assert.deepEqual(full.best.map(x=>x.id), ['B1','A1']);
  assert.equal(calculation(full.best[0]), '0.40 × 0.90 = 0.3600');
  const greedy = decode(0.6,1);
  assert.equal(greedy.expanded.length,2);
  assert.equal(greedy.best[0].id,'A1');
  assert.equal(calculation(greedy.best[0]), '0.60 × 0.55 = 0.3300');
});

test('TIGER beam probabilities normalize and search can agree at higher P(A)', () => {
  for (let i=0;i<=20;i++) {
    const {expanded,best} = decode(i/20);
    assert.ok(Math.abs(expanded.reduce((total,x)=>total+x.score,0)-1)<1e-12);
    assert.equal(best[0].score, Math.max(...expanded.map(x=>x.score)));
  }
  assert.equal(decode(0.5,1).best[0].id, 'A1');
  assert.equal(decode(0.65,2).best[0].id,'A1');
});
