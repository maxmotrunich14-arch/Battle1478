import test from 'node:test';
import assert from 'node:assert/strict';
import {drawBowCharge} from '../src/weapons/visuals/bow.js';

test('Bow midpoint glows exactly when a shot becomes available',()=>{
  function draw(progress){
    const calls=[];
    const c={save(){},restore(){},translate(){},scale(...v){calls.push(v)},
      fillRect(...rect){calls.push({rect,color:this.fillStyle,glow:this.shadowColor})}};
    drawBowCharge(c,{x:0,y:0},progress,.5,46,1.6);
    return calls;
  }
  assert.ok(!draw(.49).some(v=>v.color==='#82ffe0'));
  assert.ok(draw(.5).some(v=>v.color==='#82ffe0'&&v.glow==='#66ffd4'));
  assert.deepEqual(draw(.5)[0],[1.6,1.6]);
});
