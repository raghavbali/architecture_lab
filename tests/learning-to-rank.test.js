import test from 'node:test';
import assert from 'node:assert/strict';
import {compute} from '../docs/lessons/learning-to-rank/index.js';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8);
const base=compute(0.5,1,4);

test('ramen slate, pair correction and single-leaf step',()=>{
  assert.equal(base.ranking,'B → A → C');
  close(base.ndcg,(1+3/Math.log2(3))/(3+1/Math.log2(3)));
  close(base.swaps[0],1-base.ndcg);
  close(base.pairLoss,Math.log(1+Math.exp(0.5)));
  close(base.lambda.reduce((a,b)=>a+b),0);
  close(base.lambda[0],0.167383122);
  close(base.increment,0.228675248);
});

test('same ordering, improved margins, lower ListNet and RankNet losses',()=>{
  const better=compute(0.9,1,4);
  close(better.ndcg,base.ndcg);
  assert.ok(better.listLoss<base.listLoss);
  assert.ok(better.pairLoss<base.pairLoss);
  close(compute(1.1,1,4).ndcg,1);
});

test('ties use alphabetical order and half-count soft comparisons',()=>{
  const r=compute(0,0,4);
  assert.equal(r.ranking,'A → B → C');
  assert.deepEqual(r.softRanks,[2,2,2]);
  close(r.listLoss,Math.log(3));
});

test('sharpening distinct scores approaches exact NDCG',()=>{
  close(compute(0.5,1,100).approx,base.ndcg);
  close(base.approx,0.772649397);
  close(base.listLoss,1.102920722);
});
