import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnCopy,reviveCopy,stepArrows} from '../src/duel.js';
import {initLoot,dropBone,collect,heal,rainBones} from '../src/roomLoot.js';

test('Centre releases three staggered bones that cannot be collected in flight',()=>{
  const room={nextDrop:900},p=spawn(0,'A');
  initLoot(room);
  rainBones(room,899);
  assert.equal(room.loot.piles.length,0);
  rainBones(room,900);
  rainBones(room,1000);
  assert.equal(room.loot.piles.length,3);
  const first=room.loot.piles[0];
  p.x=first.x;p.y=first.y;
  collect(room,[p],first.ready-1);
  assert.equal(p.bones,0);
  collect(room,[p],first.ready);
  assert.equal(p.bones,1);
  assert.equal(room.loot.piles.length,2);
});

test('Dropped bones transfer once and healing costs three bones once per round',()=>{
  const room={},p=spawn(0,'A'),q=spawn(1,'B');
  initLoot(room);
  p.bones=1;q.x=p.x+105;
  dropBone(room,p,0,0);
  dropBone(room,p,0,1000);
  collect(room,[p,q],500);
  assert.equal(q.bones,0);
  collect(room,[p,q],900);
  collect(room,[p,q],950);
  assert.deepEqual([p.bones,q.bones],[0,1]);
  q.hp=6;heal(q);assert.equal(q.hp,6);
  q.bones=6;heal(q);heal(q);
  assert.deepEqual([q.hp,q.bones],[20,3]);
  q.hp=8;heal(q);assert.equal(q.hp,8);
});

test('Training copy dies, drops a bone and revives without ending the round',()=>{
  const room={arrows:[]},p=spawn(0,'A');
  initLoot(room);
  const u=spawnCopy(p.x,p.y);
  assert.equal(u.hp,20);
  room.arrows.push({owner:p.id,x:p.x,y:p.y,angle:0,left:500,speed:500,damage:20,pierce:1,hit:[]});
  stepArrows(room,[p,u],1,200);
  assert.equal(u.hp,0);
  assert.ok(!room.result);
  p.x=u.x;collect(room,[p],300);
  assert.equal(p.bones,1);
  assert.equal(room.impacts[0].targetId,u.id);
  reviveCopy(u,2399);
  assert.equal(u.hp,0);
  reviveCopy(u,2400);
  assert.equal(u.hp,20);
});
