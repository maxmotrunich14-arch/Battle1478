import test from 'node:test';
import assert from 'node:assert/strict';
import {resetRound} from '../rooms.js';
import {phase,checkReady,scoreMatch} from '../src/arenaRounds.js';
import {spawn,damage} from '../src/duel.js';

function game(){
  const a={player:spawn(0,'А')},b={player:spawn(1,'Б')};
  const room={members:new Set([a,b]),round:0};
  resetRound(room,0);
  return {room,a,b,p:a.player,q:b.player};
}

test('Ready, countdown repeat each round',()=>{
  const {room,a,b,p}=game();
  room.ready.add(a);
  checkReady(room,15000);
  assert.equal(phase(room,20000),'ready');
  room.ready.add(b);
  checkReady(room,20000);
  assert.equal(phase(room,20000),'count');
  assert.equal(phase(room,22999),'count');
  assert.equal(phase(room,23000),undefined);
  assert.equal(room.nextDrop,27500);
  resetRound(room,40000);
  assert.equal(p.speed,186);
  assert.equal(room.ready.size,0);
});

test('A duel survives two ties, resets combat state and retains the score',()=>{
  const {room,a,b,p,q}=game();
  const winners=[q,p,q,p,p,q,q,q];
  for(const [i,winner] of winners.entries()){
    const now=i*20000;
    if(i)resetRound(room,now);
    assert.equal(room.round,i+1);
    assert.equal(room.ready.size,0);
    assert.equal(p.hp,p.maxHp);
    assert.equal(q.hp,q.maxHp);
    assert.equal(p.drawStarted,null);
    assert.equal(room.arrows.length,0);
    room.ready.add(a);room.ready.add(b);
    checkReady(room,now);
    for(const offset of [0,1000,2000])assert.equal(phase(room,now+offset),'count');
    assert.equal(phase(room,now+3000),undefined);
    p.drawStarted=now+3000;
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
