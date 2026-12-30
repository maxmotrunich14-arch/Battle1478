import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnCopy,reviveCopy,stepArrows} from '../src/duel.js';
import {initLoot,dropBone,collect,heal,rainBones,fountainPoints,fountainBoneSpacing} from '../src/roomLoot.js';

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
  assert.equal(p.xp,1);
  assert.equal(room.nextDrop,40900);
  assert.equal(room.loot.piles.length,2);
});

test('A thrown bone cannot grant a second talent point; FFA retains its original timing and rewards',()=>{
  for(const ffa of [false,true]){
    const room={ffa,nextDrop:0},p=spawn(0,'А');
    initLoot(room);
    rainBones(room,0);
    assert.equal(room.nextDrop,ffa?8000:40000);
    const first=room.loot.piles[0];
    p.x=first.x;p.y=first.y;
    collect(room,[p],2000);
    assert.equal(p.xp,ffa?0:1);
    dropBone(room,p,Math.atan2(p.y,p.x),2100);
    const thrown=room.loot.piles.at(-1);
    p.x=thrown.x;p.y=thrown.y;
    collect(room,[p],3000);
    assert.equal(p.bones,1);
    assert.equal(p.xp,ffa?0:1);
  }
});

test('Central fountain never launches bones onto an occupied landing spot',()=>{
  const room={nextDrop:900};
  initLoot(room);
  for(const now of [900,40900,80900]){
    rainBones(room,now);
    for(let i=0;i<room.loot.piles.length;i++){
      const p=room.loot.piles[i];
      assert.ok(Math.abs(Math.hypot(p.x,p.y)-125)<1e-6);
      for(const q of room.loot.piles.slice(i+1))
        assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=fountainBoneSpacing);
    }
  }
  const occupied={x:125,y:0};
  const fresh=fountainPoints([occupied],()=>0);
  assert.ok(fresh.every(p=>Math.hypot(p.x-occupied.x,p.y-occupied.y)>=fountainBoneSpacing));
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
test('Training infinite bones can heal and throw without spending the stock',()=>{
  const room={},p=spawn(0,'Тренировка');
  initLoot(room);p.bones=0;p.infiniteBones=true;p.hp=10;p.maxHp=40;
  assert.equal(heal(p),undefined);
  assert.equal(p.hp,30);
  assert.equal(p.bones,0);
  p.hp=20;p.healed=false;
  assert.equal(dropBone(room,p,0,0),undefined);
  assert.equal(p.bones,0);
  assert.equal(room.loot.piles.length,1);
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
