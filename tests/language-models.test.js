import test from 'node:test';
import assert from 'node:assert/strict';
import {examples,loss} from '../docs/lessons/language-models/play.js';

test('adjective translation follows the noun while English completion cannot see tea', () => {
  assert.deepEqual(examples(), [
    ['Bahdanau','pour hot tea now','start versez du thé','chaud'],
    ['BERT','pour [MASK] tea now','No decoder','hot'],
    ['GPT','No encoder','start pour','hot'],
    ['T5','pour ⟨X⟩ tea now','start ⟨X⟩','hot']
  ]);
});

test('each position moves the blank and preserves a causal GPT prefix', () => {
  const tokens = ['pour','hot','tea','now'];
  tokens.forEach((word,i)=>{
    const [,bert,gpt,t5] = examples(i+1);
    assert.equal(bert[1].replace('[MASK]',word),tokens.join(' '));
    assert.equal(t5[1].replace('⟨X⟩',word),tokens.join(' '));
    assert.equal(gpt[2],['start',...tokens.slice(0,i)].join(' '));
    assert.equal(gpt[3], word);
  });
});

test('a larger correct logit reduces negative log likelihood', () => {
  assert.equal(loss().probability.toFixed(3),'0.731');
  assert.equal(loss().nll.toFixed(3),'0.313');
  assert.equal(loss(0).nll,Math.log(2));
  assert.ok(loss(-4).nll > loss(0).nll && loss(0).nll > loss(4).nll);
});
