import test from 'node:test';
import assert from 'node:assert/strict';
import {damage,spawn} from '../src/duel.js';
import {bloodPattern} from '../src/impacts.js';

test('Blood tracks only HP actually removed from opponents',()=>{
  const a=spawn(0,'A'),b=spawn(1,'B'),room={};
  b.dodge=true;
  damage(room,b,6,a,0);
  b.dodge=null;
  damage(room,b,0,a,1);
  damage(room,a,2,a,2);
  damage(room,{...b,skeleton:true},3,a,3);
  assert.equal(a.blood,0);
  damage(room,b,3,a,4);
  assert.equal(a.blood,3);
  damage(room,b,30,a,5);
  damage(room,b,5,a,6);
  assert.equal(a.blood,20);
  assert.equal(b.blood,0);
  assert.equal(room.impacts.at(-1).damage,17);
});

test('Blood pools at the feet and sprays forward in proportion to actual damage',()=>{
  for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const hit={angle,seed:13,damage:1};
    const small=bloodPattern(hit);
    assert.deepEqual(bloodPattern({...hit,lethal:true}),small);
    const large=bloodPattern({...hit,damage:6});
    assert.ok(large.drops.length>small.drops.length);
    assert.ok(large.drops[0].r>small.drops[0].r);
    assert.equal(Math.hypot(large.drops[0].x,large.drops[0].y),0);
    for(const d of large.drops.filter(d=>d.tail)){
      assert.ok(d.x*Math.cos(angle)+d.y*Math.sin(angle)>0);
      assert.ok(d.land<600);
    }
  }
});
