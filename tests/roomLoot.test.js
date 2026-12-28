import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,damage,stepArrows} from '../src/duel.js';
import {initLoot,spawnMob,dropBone,collect,heal,stepMobs} from '../src/roomLoot.js';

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

test('Skeleton approaches, dies to arrow and leaves collectible loot without ending PvP',()=>{
  const room={skeletons:true,arrows:[],nextSpawn:10000},p=spawn(0,'A');
  initLoot(room);
  const u=spawnMob(room,p);
  u.x=p.x+400;u.y=p.y;
  stepMobs(room,[p],.1,100,damage);
  assert.ok(u.x<p.x+400);
  room.arrows.push({owner:p.id,x:p.x,y:p.y,angle:0,left:500,speed:500,damage:20,pierce:1,hit:[]});
  stepArrows(room,[p,u],1,200);
  assert.equal(u.hp,0);
  assert.ok(!room.result);
  p.x=u.x;collect(room,[p],300);
  assert.ok(p.bones>=1&&p.bones<=3);
});
