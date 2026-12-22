import test from 'node:test';
import assert from 'node:assert/strict';
import {compute as evalRun} from '../docs/lessons/llm-evaluation/index.js';
import {compute as sft} from '../docs/lessons/llm-sft/index.js';
import {compute as alignment} from '../docs/lessons/llm-alignment/index.js';
import {comparePrompts} from '../docs/lessons/prompt-optimization/play.js';
import {tokenMetrics,computeAllocation} from '../docs/lessons/llm-pretraining/play.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≈ ${b}`);
test('better aggregate quality can fail an exception gate and uncertainty check',()=>{
  const r=evalRun(12,5,6); assert.equal(r.after,82); assert.equal(r.before,78); near(r.delta,.04); near(r.exceptionDelta,-.2); assert.ok(r.low<0&&r.high>0); assert.equal(r.gate,false); near(r.observed,.92);
});
test('judge errors cannot change adjudicated release decision',()=>{
  for(let f=0;f<=16;f++) for(let g=0;g<=14;g++) for(let j=0;j<=10;j++){
    const r=evalRun(f,g,j), clean=evalRun(f,g,0); assert.equal(r.gate,clean.gate); near(r.delta,clean.delta); assert.equal(r.tp+r.tn+r.fp+r.fn,100); assert.ok(Number.isFinite(r.kappa));
  } assert.equal(evalRun(16,0,10).gate,true);
});
test('prompt selection respects unsupported claims and token utility',()=>{
  assert.ok(comparePrompts().winner.name.startsWith('B')); assert.ok(comparePrompts(.02,1).winner.name.startsWith('C')); assert.ok(comparePrompts(.5,2).winner.name.startsWith('A'));
});
test('causal token loss decreases for improved probability; budget tokens scale inversely',()=>{
  near(tokenMetrics(.25).nll,-(Math.log(.5)+Math.log(.25)+Math.log(.8))/3); assert.ok(tokenMetrics(.5).perplexity<tokenMetrics(.25).perplexity); assert.equal(computeAllocation(2).tokensB,10);
});
test('response mask and low rank parameters isolate distinct effects',()=>{
  near(sft(.6,.2,4).assistantNll,sft(.6,.9,4).assistantNll); assert.ok(sft(.6,.2,4).fullNll>sft(.6,.9,4).fullNll); assert.equal(sft(.6,.2,4).adapterParams,32768); assert.equal(sft(.6,.2,8).adapterParams,65536);
});
test('reward pair loss, normalized advantages and KL remain distinct',()=>{
  const r=alignment(); near(r.advantages.reduce((a,b)=>a+b,0),0); assert.ok(alignment(2).rmLoss<alignment(1).rmLoss); near(alignment(1,0,.5).kl,0);
});
