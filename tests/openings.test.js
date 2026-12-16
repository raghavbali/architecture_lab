import test from 'node:test';
import assert from 'node:assert/strict';
import lessons from '../docs/catalog.js';
import {openings} from '../docs/openings.js';

test('Each editorial highlight occurs in its lesson introduction', () => {
  for (const [id, [deck, phrase]] of Object.entries(openings)) {
    const lesson = lessons.find(l => l.id === id);
    assert.ok(deck && lesson?.stages[0].intro.includes(phrase), id);
  }
});
