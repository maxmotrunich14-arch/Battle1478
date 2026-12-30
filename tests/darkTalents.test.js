import {test} from 'node:test';
import assert from 'node:assert/strict';
import {learn,canLearn,learnable,intercept,bowSpeed,revealNearby,summon,stepBows,shadowStrike,volley,orb,ward,nova} from '../src/darkTalents.js';
import {spawn,stepArrows,damage,fire,beginDraw,drawMs} from '../src/duel.js';
import {clearRange,walls} from '../src/cover.js';

test('Each level-one talent costs one point and all three can be learned',()=>{
  const p=spawn(0,'A');
  assert.equal(learn(p,'archer','veil'),false);
  p.xp=3;
  assert.equal(learn(p,'archer',null),true);
  assert.equal(learn(p,'mage',null),false);
  assert.equal(learn(p,'mage','sight'),false);
  assert.equal(learn(p,'archer','veil'),true);
  assert.equal(learn(p,'archer','veil'),false);
  assert.deepEqual([p.level,p.xp,p.talents],[1,2,['veil']]);
  assert.equal(learn(p,'archer','squad'),true);
  assert.equal(learn(p,'archer','sight'),true);
  assert.equal(learn(p,'archer','squad'),false);
  assert.deepEqual([p.level,p.xp,p.talents],[1,0,['veil','squad','sight']]);
  assert.equal(learn(p,'archer',null),true);
});
test('Training infinite talent points do not consume earned points',()=>{
  const p=spawn(0,'Тренировка');
  p.arenaMode=true;p.infiniteTalents=true;p.xp=0;
  for(const id of ['veil','squad','sight'])assert.equal(learn(p,'archer',id),true);
  assert.equal(p.xp,0);
  assert.deepEqual(p.talents,['veil','squad','sight']);
});
test('Lead matches target and arrow positions at different speeds',()=>{
  for(const v of [110,186,382])for(const speed of [bowSpeed(.5),bowSpeed(1),1200]){
    const p=intercept({x:0,y:0},{x:400,y:0,vy:v},speed);
    assert.ok(Math.abs(Math.hypot(p.x,p.y)-speed*p.t)<1e-6);
    assert.equal(p.y,v*p.t);
  }
  assert.equal(intercept({x:0,y:0},{x:1,y:0,vx:1200},900),null);
});
test('Smoke ends on proximity at 360 units or timeout',()=>{
  const p=spawn(0,'A'),q=spawn(1,'B');
  p.hiddenUntil=3000;
  revealNearby(p,[p,q],2999);assert.equal(p.hiddenUntil,3000);
  revealNearby(p,[p,q],3000);assert.equal(p.hiddenUntil,0);
  p.hiddenUntil=6000;q.x=p.x+361;
  revealNearby(p,[p,q],3100);assert.equal(p.hiddenUntil,6000);
  q.x=p.x+359;
  revealNearby(p,[p,q],3101);assert.equal(p.hiddenUntil,0);
});
test('Three full draws have unobstructed lines and land one second apart',()=>{
  const owner=spawn(0,'A'),enemy=spawn(1,'B'),targets=[owner,enemy];
  const room={bows:[],arrows:[]};
  owner.talents=['squad'];
  assert.ok(summon(room,owner,targets,0));
  assert.equal(summon(room,owner,targets,1),false);
  assert.equal(room.bows.length,3);
  for(const b of room.bows){
    assert.ok(Math.abs(Math.hypot(b.x-enemy.x,b.y-enemy.y)-600)<.001);
    assert.ok(clearRange(b,b.angle,600)>599.99);
  }
  for(let i=0;i<3;i++){
    const now=2000+i*1000;
    stepBows(room,targets,now-1);assert.equal(room.arrows.length,0);
    stepBows(room,targets,now);assert.equal(room.arrows.length,1);
    stepArrows(room,targets,1,now);
    assert.equal(enemy.hp,20-6*(i+1));
  }
});
test('Summoned bows lead a moving target at release using arrow flight speed',()=>{
  const owner=spawn(0,'A'),enemy=spawn(1,'B'),targets=[owner,enemy];
  const room={bows:[],arrows:[]};
  owner.talents=['squad'];
  assert.equal(summon(room,owner,targets,0),true);
  enemy.vx=0;enemy.vy=186;
  const bows=room.bows.map(b=>({...b}));
  stepBows(room,targets,2000);
  assert.equal(room.arrows.length,1);
  const bow=bows[0],lead=intercept(bow,enemy,bowSpeed(1));
  assert.ok(lead&&lead.y>enemy.y);
  assert.ok(Math.abs(room.arrows[0].angle-Math.atan2(lead.y-bow.y,lead.x-bow.x))<1e-9);
});
test('Higher tiers unlock one step at a time and raise hero level',()=>{
  const p=spawn(0,'A');
  p.xp=6;
  assert.equal(learn(p,'archer','shadow'),false);
  assert.equal(learn(p,'archer','volley'),false);
  assert.equal(learn(p,'archer','veil'),true);
  assert.equal(p.level,1);
  assert.equal(learn(p,'archer','volley'),false);
  assert.equal(learn(p,'archer','shadow'),true);
  assert.equal(p.level,2);
  assert.equal(learn(p,'archer','volley'),true);
  assert.equal(p.level,3);
  assert.equal(learn(p,'archer','vigor'),true);
  assert.equal(p.xp,2);
  assert.equal(learnable(p),true);
  assert.equal(learn(p,'archer','swift'),true);
  assert.equal(learn(p,'archer','pierce'),true);
  assert.equal(p.xp,0);
  assert.equal(canLearn(p,'archer','hunter'),false);
  assert.equal(learnable(p),false);
  assert.equal(learn(p,'mage','hex'),false);
  assert.equal(learn(p,'mage',null),false);
});
test('Mage branch opens its own three tiers and locks to mage',()=>{
  const p=spawn(0,'A');
  p.xp=3;
  assert.equal(learn(p,'mage','orb'),false);
  assert.equal(learn(p,'mage','hex'),true);
  assert.equal(p.branch,'mage');
  assert.equal(learn(p,'archer','veil'),false);
  assert.equal(learn(p,'mage','orb'),true);
  assert.equal(p.level,2);
  assert.equal(learn(p,'mage','nova'),true);
  assert.equal(p.level,3);
  assert.deepEqual(p.talents,['hex','orb','nova']);
  assert.equal(p.xp,0);
});
test('Max health talents apply once when learned',()=>{
  const p=spawn(0,'A');
  p.xp=10;
  for(const id of ['veil','shadow','vigor'])assert.equal(learn(p,'archer',id),true);
  assert.deepEqual([p.maxHp,p.hp],[30,30]);
  assert.equal(learn(p,'archer','vigor'),false);
  assert.equal(p.maxHp,30);
  const mage=spawn(1,'M');
  mage.xp=10;
  for(const id of ['hex','orb','pact'])assert.equal(learn(mage,'mage',id),true);
  assert.deepEqual([mage.maxHp,mage.hp],[40,40]);
});
test('Hex, echo, shell and pact change outgoing hits',()=>{
  const room={},mage=spawn(0,'M'),target=spawn(1,'T');
  mage.talents=['hex'];
  damage(room,target,4,mage,1000);
  assert.equal(target.hp,16);
  assert.equal(target.hexUntil,5000);
  damage(room,target,4,mage,1100);
  assert.equal(target.hp,11);
  target.hp=20;target.hexUntil=0;mage.talents=['pact'];
  damage(room,target,10,mage,2000);
  assert.equal(target.hp,9);
  target.hp=20;target.talents=['shell'];
  damage(room,target,10,mage,2100);
  assert.equal(target.hp,11);
  target.talents=[];target.hp=20;mage.talents=['echo'];mage.echoCount=0;
  damage(room,target,4,mage,3000);
  damage(room,target,4,mage,3001);
  damage(room,target,4,mage,3002);
  assert.equal(target.hp,4);
});
test('Dark ward absorbs one hit and leech heals on its cooldown',()=>{
  const room={},a=spawn(0,'A'),b=spawn(1,'B');
  b.talents=['ward'];
  assert.equal(ward(b,1000),true);
  assert.equal(ward(b,2000),false);
  damage(room,b,10,a,1500);
  assert.equal(b.hp,20);
  damage(room,b,10,a,1600);
  assert.equal(b.hp,10);
  a.hp=10;a.talents=['leech'];b.hp=20;
  damage(room,b,4,a,2000);
  assert.equal(a.hp,11);
  damage(room,b,4,a,2100);
  assert.equal(a.hp,11);
  damage(room,b,4,a,2300);
  assert.equal(a.hp,12);
});
test('Swift draw, piercing arrow and flat bow damage apply to shots',()=>{
  const p=spawn(0,'A'),normal=drawMs(p);
  p.talents=['swift'];
  assert.ok(Math.abs(drawMs(p)-normal*.75)<1e-6);
  const room={arrows:[]};
  p.talents=['pierce','hunter'];
  assert.equal(beginDraw(p,0,0),true);
  assert.equal(fire(room,p,0,drawMs(p)+10,()=>.5),true);
  assert.equal(room.arrows[0].pierce,2);
  assert.equal(room.arrows[0].damage,7);
});
test('Shadow arrow, volley, orb and nova spawn their attacks with cooldowns',()=>{
  const a=spawn(0,'A'),b=spawn(1,'B'),c=spawn(2,'C'),room={arrows:[],novas:[]};
  a.x=-300;a.y=0;b.x=100;b.y=0;c.x=-200;c.y=0;
  a.talents=['shadow'];
  assert.equal(shadowStrike(room,a,[a,b,c],1000),true);
  assert.equal(room.arrows.length,1);
  assert.equal(room.arrows[0].damage,3);
  assert.ok(Math.abs(Math.atan2(b.y-a.y,b.x-a.x)-room.arrows[0].angle)<1e-9);
  assert.equal(shadowStrike(room,a,[a,b,c],1500),false);
  a.talents=['volley'];
  assert.equal(volley(room,a,0,2000),true);
  assert.equal(room.arrows.length,6);
  assert.equal(volley(room,a,0,3000),false);
  a.talents=['orb'];
  assert.equal(orb(room,a,0,4000),true);
  assert.equal(room.arrows.at(-1).damage,4);
  assert.equal(room.arrows.at(-1).pierce,3);
  assert.equal(orb(room,a,0,4100),false);
  a.x=0;a.y=0;b.x=100;b.y=0;c.x=80;c.y=50;
  a.talents=['nova'];
  const cast=nova(room,a,[a,b,c],5000);
  assert.deepEqual(cast.victims.map(v=>v.id),[1,2]);
  assert.equal(cast.damage,5);
  assert.equal(room.novas.length,1);
  assert.equal(nova(room,a,[a,b,c],5100),null);
});
test('Cover preserves reflections and quarter turns; centre is square',()=>{
  for(const w of walls){
    assert.ok(walls.some(q=>Math.hypot(q.x-w.y,q.y+w.x)<1e-6));
    assert.ok(walls.some(q=>Math.hypot(q.x+w.x,q.y-w.y)<1e-6));
  }
  assert.equal(clearRange({x:-100,y:25},0,200),74);
  assert.equal(clearRange({x:-100,y:27},0,200),200);
});
