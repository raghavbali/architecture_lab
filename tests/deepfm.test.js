import test from 'node:test';
import assert from 'node:assert/strict';
import {predict, initial, percent} from '../docs/lessons/deepfm/play.js';

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-10, a+' ≠ '+b);
test('DeepFM adds each pair once before the final sigmoid', () => {
  const score = predict(initial.diner, initial.time);
  assert.equal(score.pairs.length, 3);
  [0.38,0.2,0.32].forEach((value,i) => near(score.pairs[i], value));
  near(score.fm,-0.7);
  near(score.deep,0.2);
  near(score.logit,-0.5);
  assert.equal(percent(score.probability), '37.8%');
});

test('one shared coordinate affects two pairs and can switch off the ReLU', () => {
  const score = predict(0.3,0.5);
  near(score.deep,0);
  near(score.pairs[0],0.26);
  near(score.pairs[1],0.16);
  near(score.pairs[2],0.32);
  assert.ok(predict(-1,0.5).probability < score.probability);
  assert.ok(predict(0.3,1).deep > 0);
});
