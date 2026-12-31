import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearRange,walls} from '../src/cover.js';

test('Cover preserves reflections and quarter turns; centre is square',()=>{
  for(const w of walls){
    assert.ok(walls.some(q=>Math.hypot(q.x-w.y,q.y+w.x)<1e-6));
    assert.ok(walls.some(q=>Math.hypot(q.x+w.x,q.y-w.y)<1e-6));
  }
  assert.equal(clearRange({x:-100,y:25},0,200),74);
  assert.equal(clearRange({x:-100,y:27},0,200),200);
});
