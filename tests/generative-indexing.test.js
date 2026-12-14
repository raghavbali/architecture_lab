import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieve} from '../docs/lessons/generative-indexing/play.js';

test('Gryphon expands collisions and ignores beam probability when ranking',()=>{
  const {kept,items,ranked}=retrieve();
  assert.equal(kept.length,2);
  assert.deepEqual(items.map(i=>i.id),['A','A','B']);
  assert.deepEqual(ranked.map(i=>i.name),['Broth science','Quick ramen','Ramen basics']);
});

test('Gryphon item scores only affect the retained pool',()=>{
  assert.equal(retrieve(1).ranked[0].name,'Quick ramen');
  assert.equal(retrieve(1,0).ranked[0].name,'Ramen basics');
  assert.equal(retrieve(2,0.95).ranked[0].name,'Quick ramen');
  assert.equal(retrieve(3).items.length,4);
  assert.equal(retrieve().ranked[0].score,0.83);
});
