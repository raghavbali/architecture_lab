import test from 'node:test';
import assert from 'node:assert/strict';
import {tracks,edges} from '../docs/graph.js';
import lessons from '../docs/catalog.js';

test('every lesson has a unique graph node and a path from DCNv2',()=>{
  const ids = Object.values(tracks).flat().map(([id])=>id);
  assert.deepEqual(ids.sort(),lessons.map(l=>l.id).sort());
  const reached = new Set(['dcn-v2']);
  for(const id of reached) {
    for(const [a,b] of edges) {
      if(id===a) reached.add(b);
      if(id===b) reached.add(a);
    }
  }
  assert.deepEqual([...reached].sort(),ids);
  for(const [a,b,why] of edges) assert.ok(a!==b && ids.includes(a) && ids.includes(b) && why);
});
