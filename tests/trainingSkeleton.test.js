import test from 'node:test';
import assert from 'node:assert/strict';
import {trainingSkeleton,stepSkeleton,skeletonState} from '../src/trainingSkeleton.js';
import {spawn,stepArrows,damage} from '../src/duel.js';
import {initLoot,collect} from '../src/roomLoot.js';

test('Training infantry pursues, charges and strikes without sending its target',()=>{
  const hero=spawn(0,'Test'),u=trainingSkeleton(hero.x,hero.y),room={skeleton:u};
  u.phase=0;
  let charged=false;
  for(let i=0;i<600&&hero.hp===hero.maxHp;i++){
    stepSkeleton(room,hero,1/30,i*1000/30,()=>0);
    if(u.lunge){
      charged=true;
      assert.equal(skeletonState(u).lunge,undefined);
    }
  }
  assert.ok(charged);
  assert.ok(hero.hp<hero.maxHp);
});

test('A lethal arrow creates one heap, collectible only after the scatter',()=>{
  const hero=spawn(0,'Test'),u=trainingSkeleton(hero.x,hero.y);
  const room={arrows:[{x:hero.x,y:hero.y,angle:0,speed:1000,left:500,damage:50,owner:hero.id,hit:[],pierce:1}]};
  initLoot(room);
  stepArrows(room,[hero,u],.3,100);
  assert.equal(u.hp,0);
  damage(room,u,20,hero,100);
  assert.equal(room.loot.piles.length,1);
  assert.equal(room.result,undefined);
  hero.x=u.x;
  collect(room,[hero],749);
  assert.equal(hero.bones,0);
  collect(room,[hero],750);
  assert.equal(hero.bones,1);
  assert.equal(room.pickups[0].remains,true);
  assert.equal(room.loot.piles.length,0);
});
