import test from 'node:test';
import assert from 'node:assert/strict';
import {resetRound} from '../rooms.js';
import {phase,checkReady,track,visiblePlayer,skipUpgrade,scoreMatch} from '../src/arenaRounds.js';
import {learn} from '../src/darkTalents.js';
import {spawn,stepArrows,damage} from '../src/duel.js';

function game(){
  const a={player:spawn(0,'А')},b={player:spawn(1,'Б')};
  const room={members:new Set([a,b]),round:0};
  resetRound(room,0);
  return {room,a,b,p:a.player,q:b.player};
}

test('Ready, timed upgrades and countdown repeat each round',()=>{
  const {room,a,b,p}=game();
  room.ready.add(a);
  checkReady(room,15000);
  assert.equal(phase(room,20000),'ready');
  room.ready.add(b);
  checkReady(room,20000);
  skipUpgrade(room,20100);
  assert.equal(phase(room,29999),'upgrade');
  assert.equal(phase(room,30000),'count');
  assert.equal(phase(room,32999),'count');
  assert.equal(phase(room,33000),undefined);
  resetRound(room,40000);
  assert.equal(p.speed,186);
  assert.equal(room.ready.size,0);
});

test('Solo can skip upgrades once and keeps the full countdown',()=>{
  const room={solo:true,round:1,start:Infinity,ready:new Set([1]),members:new Set([1])};
  checkReady(room,100);
  skipUpgrade(room,350);
  skipUpgrade(room,700);
  assert.equal(phase(room,3349),'count');
  assert.equal(phase(room,3350),undefined);
  assert.equal(room.nextDrop,7850);
});

test('A duel survives two ties, resets combat state and retains the score and subclass',()=>{
  const {room,a,b,p,q}=game();
  assert.ok(learn(p,'archer',null));
  p.subclass='forest';
  const winners=[q,p,q,p,p,q,q,q];
  for(const [i,winner] of winners.entries()){
    const now=i*20000;
    if(i)resetRound(room,now);
    assert.equal(room.round,i+1);
    assert.equal(room.ready.size,0);
    assert.equal(p.subclass,'forest');
    assert.equal(p.hp,p.maxHp);
    assert.equal(q.hp,q.maxHp);
    assert.equal(p.drawStarted,null);
    assert.equal(room.arrows.length,0);
    room.ready.add(a);room.ready.add(b);
    checkReady(room,now);
    assert.equal(phase(room,now+9999),'upgrade');
    for(const offset of [10000,11000,12000])assert.equal(phase(room,now+offset),'count');
    assert.equal(phase(room,now+13000),undefined);
    p.drawStarted=now+13000;
    damage(room,winner===p?q:p,20,winner,now+14000);
    assert.equal(room.result.final,i===7);
    assert.equal(!!room.result.extended,i===3||i===5);
    assert.equal(room.result.scores.reduce((n,s)=>n+s.wins,0),i+1);
  }
  assert.deepEqual([p.wins,q.wins],[3,5]);
  assert.equal(room.result.champion.id,q.id);
});

test('Repeated ties add pairs; match winner can differ from the last round winner',()=>{
  const {room,p,q}=game();
  for(const [n,x,y,final] of [[4,2,2,false],[5,3,2,false],[6,3,3,false],[7,4,3,false],[8,5,3,true],[4,3,1,true]]){
    if(n===4)room.roundLimit=4;
    room.round=n;p.wins=x;q.wins=y;room.result={winner:q.id};
    scoreMatch(room);
    assert.equal(room.result.final,final);
    if(x===y)assert.equal(room.roundLimit,n+2);
    if(final)assert.equal(room.result.champion.id,p.id);
  }
});

test('Arena and FFA keep separate second tiers and both unlock tier three',()=>{
  for(const arenaMode of [true,false]){
    const p={arenaMode,talents:[],xp:3};
    assert.ok(learn(p,'archer','sight'));
    assert.equal(learn(p,'archer',arenaMode?'swift':'trail'),false);
    assert.ok(learn(p,'archer',arenaMode?'trail':'swift'));
    assert.ok(learn(p,'archer',arenaMode?'night':'volley'));
  }
});

test('Private trail matures once and survives a round change without stacking',()=>{
  const {room,a,p}=game();
  p.talents=['trail'];
  track(a,0);
  track(a,4999);
  assert.equal(p.speed,186);
  track(a,5000);
  assert.equal(p.speed,186*1.3);
  p.y+=80;track(a,5100);
  assert.equal(p.speed,186);
  resetRound(room,6000);
  track(a,7000);
  assert.equal(p.speed,186*1.3);
  assert.equal(a.trail.length,2);
  assert.equal(p.trail,undefined);
});

test('Arrow sweeps landed fountain loot only and spends blindness on a damaging hit',()=>{
  const {room,p,q}=game();
  p.talents=['blind','robin'];p.blindArmed=true;
  q.x=160;
  const arrow={owner:p.id,x:0,y:0,angle:0,left:300,speed:900,damage:4,hit:[],pierce:1};
  room.arrows.push(arrow);
  room.loot.piles.push(...[0,2000].map(ready=>({x:125,y:0,amount:1,fountain:true,ready})),
    {x:100,y:0,amount:1,ready:0},{x:230,y:0,amount:1,ready:0,fountain:true});
  stepArrows(room,[p,q],.05,500);
  assert.ok(p.blindArmed);
  stepArrows(room,[p,q],.3,1000);
  assert.equal(p.bones,1);
  assert.equal(p.xp,1);
  assert.equal(room.loot.piles.length,3);
  assert.equal(room.pickups[0].id,p.id);
  assert.equal(q.blindUntil,6000);
  assert.equal(visiblePlayer(q,p,5999).x,undefined);
  assert.equal(visiblePlayer(p,q,5999),q);
  assert.equal(visiblePlayer(q,p,6000),p);
  p.x=q.x-400;
  assert.equal(visiblePlayer(q,p,5999),p);
  assert.equal(p.blindArmed,false);
  assert.equal(p.blindReady,16000);
});
