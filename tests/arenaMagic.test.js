import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,damage,drawCharge,drawMs,stepArrows} from '../src/duel.js';
import {activate,monsters,flee,pulse,vision} from '../src/arenaMagic.js';
import {track,visiblePlayer} from '../src/arenaRounds.js';
import {learn} from '../src/darkTalents.js';
import {magicOrbAppearance} from '../src/magicProjectiles.js';

function hero(branch,skills){
  const p=spawn(0,'Тест');
  p.arenaMode=true;p.xp=10;
  for(const skill of skills)assert.ok(learn(p,branch,skill));
  return p;
}
test('Only the arena mage replaces arrows with purple variations of magic bolts',()=>{
  const mage=hero('mage',['fear']),archer=hero('archer',['veil']);
  assert.deepEqual(magicOrbAppearance(mage,0),{magic:true,orbStyle:0});
  assert.deepEqual(magicOrbAppearance(mage,1),{magic:true,orbStyle:1});
  assert.deepEqual(magicOrbAppearance(mage,2),{magic:true,orbStyle:2});
  assert.equal(magicOrbAppearance(archer,0),null);
  assert.equal(magicOrbAppearance({...mage,arenaMode:false},0),null);
});
test('Night stacks with hunter and expires mid-draw, critical hits roll per hit',()=>{
  const p=hero('archer',['sight','trail','night','marksman']);
  const q=spawn(1,'Цель'),ws={player:p};
  activate(p,'night',100);
  activate(p,'night',500);
  assert.equal(p.nightUntil,10100);
  track(ws,100);
  assert.equal(p.speed,186*1.1);
  assert.equal(drawMs(p),2000/1.2);
  assert.ok(Math.abs(drawCharge(p,9600,10600)-.63)<1e-6);
  p.x+=200;track(ws,10100);
  assert.equal(p.speed,186);
  damage({},q,3,p,1000,()=>.49);
  damage({},q,3,p,1100,()=>.5);
  assert.equal(q.hp,11);
});
test('Marks require two hits by the same archer within five seconds',()=>{
  const p=hero('archer',['veil','robin','prey']),q=spawn(1,'Цель');
  const hit=t=>damage({},q,1,p,t);
  hit(0);hit(5000);
  assert.equal(vision(q,5000),Infinity);
  hit(9999);
  assert.equal(vision(q,14998),300);
  assert.equal(visiblePlayer(q,p,14998).concealed,true);
  assert.equal(vision(q,14999),Infinity);
});
test('Fear forces movement, and dodge wave slows only within 1500',()=>{
  const p=hero('mage',['fear','pulse']),q=spawn(1,'Цель'),far=spawn(2,'Далеко');
  far.x=901;
  damage({},q,1,p,100);
  assert.equal(vision(q,1099),200);
  assert.ok(flee(q,500,1/30));
  assert.ok(q.x>600);
  assert.equal(flee(q,1100,1/30),false);
  pulse(p,[p,q,far],1200);
  assert.equal(far.slowUntil,undefined);
  assert.equal(drawCharge(q,1200,2200),.3);
  assert.equal(drawCharge(q,3200,4200),.5);
});
test('Only arrows that touch orbiting monsters consume them, one per arrow',()=>{
  const p=hero('mage',['sentinels']),q=spawn(1,'Цель');
  activate(p,'sentinels',500);
  const room={arrows:[]};
  for(const g of monsters(p,600)){
    const angle=Math.atan2(p.y-g.y,p.x-g.x);
    room.arrows.push({owner:q.id,angle,speed:1000,left:300,x:g.x-60*Math.cos(angle),y:g.y-60*Math.sin(angle),damage:3,hit:[],pierce:1});
    stepArrows(room,[p,q],.2,600);
    assert.equal(room.arrows.length,0);
  }
  assert.equal(p.hp,20);
  activate(p,'sentinels',19000);
  assert.equal(monsters(p,19000).length,0);
  activate(p,'sentinels',20500);
  assert.equal(monsters(p,20500).length,3);
  assert.equal(monsters(p,30500).length,0);
});
