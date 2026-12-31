import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {attachRooms,resetRound,roomOriginAllowed} from '../rooms.js';
import {advance,reconcile} from '../src/networkMovement.js';
import {spawn,beginDraw,fire,stepArrows,damage} from '../src/duel.js';
import {finishRound} from '../src/ffa.js';
import {clearRange} from '../src/cover.js';

test('Arena plays four regular rounds without progression',()=>{
  const a=spawn(0,'A'),b=spawn(1,'B');
  const room={round:0,members:new Set([{player:a},{player:b}])};
  for(let i=1;i<=4;i++){
    resetRound(room,i*20000);
    assert.equal(room.start,Infinity);
    assert.equal(room.ready.size,0);
    assert.equal(a.speed,186);
    damage(room,b,20,a,i*20000+14000);
    assert.equal(room.result.final,i===4);
    assert.ok([a,b].every(p=>!("xp" in p)));
    assert.equal(room.result.scores[0].wins,i);
  }
});

test('Side openings allow passage, curved stone stops arrows and movement',()=>{
  const p=spawn(1,'B');
  assert.equal(clearRange(p,0,400),400);
  p.y=300;
  assert.ok(clearRange(p,0,400)<200);
  advance(p,1,0,1600);
  assert.ok(p.x<800);
});

test('Hunting bow respects range, rolls and stops the round on first death',()=>{
  const room={arrows:[]},a=spawn(0,'A'),b=spawn(1,'B'),c=spawn(2,'C');
  assert.equal(a.x,-b.x);
  c.x=-200;c.y=0;
  const players=[a,b,c];
  beginDraw(a,0,10);
  fire(room,a,0,2010,()=>.5);
  assert.equal(room.arrows.length,1);
  stepArrows(room,players,2,4010);
  assert.deepEqual(players.map(p=>p.hp),[20,20,15]);
  b.x=-100;b.hp=5;
  advance(c,1,0,10,true);
  assert.ok(c.dodge);
  beginDraw(a,0,5000);
  fire(room,a,0,7000,()=>.5);
  stepArrows(room,players,2,9000);
  assert.deepEqual(players.map(p=>p.hp),[20,0,15]);
  assert.equal(room.impacts.length,2);
  assert.equal(room.impacts[1].footX,b.x);
  assert.deepEqual(room.impacts.map(h=>[h.damage,h.lethal]),[[5,false],[5,true]]);
  assert.equal(room.result.winner,0);
  assert.equal(room.result.loser,1);
  beginDraw(a,0,14000);
  fire(room,a,0,15500);
  assert.equal(room.arrows.length,0);
});

test('Bow requires half draw and scales damage with its server-timed charge',()=>{
  const room={arrows:[]},p=spawn(0,'A');
  assert.equal(beginDraw(p,0,1000),true);
  assert.equal(fire(room,p,0,1999),false);
  assert.equal(beginDraw(p,0,2000),true);
  assert.equal(fire(room,p,0,3000,()=>.5),true);
  assert.equal(room.arrows[0].charge,.5);
  assert.equal(room.arrows[0].left,460);
  assert.equal(room.arrows[0].damage,2.5);
  assert.equal(beginDraw(p,0,3000),true);
  fire(room,p,0,5000,()=>0);
  assert.equal(room.arrows[1].damage,1);
  assert.equal(beginDraw(p,0,6999),false);
  assert.equal(beginDraw(p,0,7000),true);
});

test('PvP arrows stop at the first target even when aligned',()=>{
  const room={arrows:[]},a=spawn(0,'A'),b=spawn(1,'B'),c=spawn(2,'C');
  b.x=-500;c.x=-200;c.y=0;
  beginDraw(a,0,0);
  fire(room,a,0,2000,()=>.5);
  for(let i=0;i<40;i++)stepArrows(room,[a,b,c],1/30,2000+i*33);
  assert.deepEqual([b.hp,c.hp],[15,20]);
  assert.deepEqual(room.impacts.map(h=>h.seed),[1]);
  assert.equal(room.arrows.length,0);
});

test('Cover blocks walking, rolls and arrows, including a long simulation step',()=>{
  const a=spawn(0,'A'),b=spawn(1,'B'),room={arrows:[]};
  a.y=b.y=0;a.x=-66;b.x=100;
  advance(a,1,0,100);
  assert.equal(a.x,-56);
  advance(a,1,0,100,true);
  assert.equal(a.x,-56);
  advance(a,1,0,65);
  beginDraw(a,0,0);
  fire(room,a,0,2000,()=>.5);
  assert.equal(room.arrows[0].left,30);
  stepArrows(room,[a,b],2,4000);
  assert.equal(room.arrows.length,0);
  assert.equal(b.hp,20);
});

test('FFA: three rounds, one life each, no overkill and no match winner',()=>{
  const players=[0,1,2,3].map(i=>spawn(i,`P${i}`));
  const room={ffa:true,round:0,members:new Set(players.map(player=>({player})))};
  const [a,b,c,d]=players;
  for(let i=1;i<=3;i++){
    resetRound(room,i*10000);
    assert.deepEqual(players.map(p=>[p.x,p.y]),[[-600,0],[600,0],[0,-600],[0,600]]);
    assert.ok(players.every(p=>p.hp===20));
    damage(room,b,30,a,i*10000);
    assert.equal(beginDraw(b,0,i*10000),false);
    damage(room,b,10,a,i*10000);
    damage(room,c,20,d,i*10000);
    assert.equal(room.result,null);
    damage(room,d,20,a,i*10000);
    assert.equal(room.result.final,i===3);
    assert.ok(players.every(p=>!('xp' in p)));
    assert.equal(room.result.winner,undefined);
    assert.deepEqual(room.result.scores.map(s=>s.dealt),[40*i,0,0,20*i]);
    assert.equal(room.result.until,i===3?null:i*10000+4000);
  }
});

test('FFA never resets to training after disconnects',()=>{
  const members=[0,1,2,3].map(i=>({player:spawn(i,'P')}));
  const room={ffa:true,round:0,members:new Set(members)};
  resetRound(room,0);
  for(const ws of members.slice(1)){
    room.members.delete(ws);
    finishRound(room,100);
  }
  assert.equal(room.result.final,true);
  assert.equal(room.result.scores.length,4);
  assert.equal(room.copy,null);
});

test('Delayed snapshots preserve local movement and do not replay acknowledged steps',()=>{
  const body={x:0,y:300,radius:30,facing:1};
  const pending=[{seq:1,x:1,y:0,ms:50},{seq:2,x:0,y:1,ms:50}];
  advance(body,1,0,50);
  assert.equal(body.x,9.3);
  reconcile(body,{x:0,y:300,facing:1,ack:0},pending);
  assert.deepEqual([body.x,body.y],[9.3,309.3]);
  reconcile(body,{x:9.3,y:300,facing:1,ack:1},pending);
  assert.deepEqual([body.x,body.y],[9.3,309.3]);
  reconcile(body,{x:9.3,y:309.3,facing:1,ack:2},pending);
  assert.equal(pending.length,0);
  assert.deepEqual([body.x,body.y],[9.3,309.3]);
});

test('Room upgrades accept the public host forwarded by Railway and reject foreign origins',()=>{
  const check=headers=>roomOriginAllowed({headers});
  assert.equal(check({host:'arena.up.railway.app',origin:'https://arena.up.railway.app'}),true);
  assert.equal(check({host:'arena.up.railway.app:443',origin:'https://arena.up.railway.app'}),true);
  assert.equal(check({host:'0.0.0.0:8080','x-forwarded-host':'arena.up.railway.app',origin:'https://arena.up.railway.app'}),true);
  assert.equal(check({host:'internal:8080','x-forwarded-host':'arena.up.railway.app, internal:8080',origin:'https://arena.up.railway.app'}),true);
  assert.equal(check({host:'internal:8080',forwarded:'for=10.0.0.1;host="arena.up.railway.app";proto=https',origin:'https://arena.up.railway.app'}),true);
  assert.equal(check({host:'arena.up.railway.app'}),true);
  assert.equal(check({host:'arena.up.railway.app',origin:'https://evil.example'}),false);
  assert.equal(check({host:'arena.up.railway.app',origin:'null'}),false);
});

test('Rooms synchronize movement, enforce capacity and remove empty rooms',{timeout:5000},async t=>{
  const server=createServer();
  attachRooms(server,600,{countMs:200});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const clients=[];
  t.after(()=>{
    for(const ws of clients)ws.terminate();
    server.close();
  });
  const connect=async()=>{
    const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/rooms`);
    clients.push(ws);
    await once(ws,'open');
    return ws;
  };
  function wait(ws,type,match=()=>true){
    return new Promise(resolve=>{
      function read(data){
        const m=JSON.parse(data);
        if(m.type!==type||!match(m))return;
        ws.off('message',read);
        resolve(m);
      }
      ws.on('message',read);
    });
  }
  const send=(ws,type,data={})=>ws.send(JSON.stringify({type,name:'Игрок',...data}));
  const [host,guest,b,c,extra]=await Promise.all(Array.from({length:5},connect));
  send(host,'create',{dev:true});
  const field=await wait(host,'joined');
  assert.ok(field.dev&&field.solo&&field.capacity===1);
  send(extra,'join',{code:field.code});
  assert.equal((await wait(extra,'error')).text,'Комната не найдена');
  send(host,'finish-training',{round:1});
  const dev=await wait(host,'state');
  assert.equal(dev.prep,0);
  assert.equal(dev.result,null);
  assert.equal(dev.targets.length,4);
  assert.equal(dev.copy,null);
  assert.ok(dev.ally?.ally);
  assert.equal(dev.ally.name,'Союзник');
  assert.equal(dev.ally.hp,20);
  assert.equal(dev.kills,0);
  assert.deepEqual([dev.players[0].mana,dev.players[0].energy],[100,100]);
  send(host,'test-ability',{round:1,key:'C'});
  const spent=await wait(host,'state',m=>m.players[0].mana>=80&&m.players[0].mana<100);
  assert.equal(spent.players[0].energy,100);
  send(host,'move',{round:1,inputs:[{seq:1,x:1,y:0,ms:50,roll:true}]});
  const dodged=await wait(host,'state',m=>m.players[0].energy>=50&&m.players[0].energy<100);
  assert.ok(dodged.players[0].mana>=80&&dodged.players[0].mana<100);
  send(host,'leave');
  await wait(host,'left');
  send(host,'create',{solo:true});
  const training=await wait(host,'joined');
  assert.equal(training.capacity,1);
  const solo=await wait(host,'state');
  assert.equal(solo.players.length,1);
  assert.ok(!('xp' in solo.players[0]));
  assert.deepEqual([solo.copy.x,solo.copy.y],[-350,-350]);
  assert.equal(solo.copy.hp,20);
  assert.equal(solo.mobs,undefined);
  send(host,'ready',{round:solo.round});
  await wait(host,'state',m=>m.stage==='count');
  send(host,'subclass',{round:solo.round,branch:'archer',subclass:'forest'});
  for(const id of ['veil','squad','sight'])send(host,'learn',{round:solo.round,branch:'archer',id});
  send(host,'training-toggle',{round:solo.round,resource:'talents'});
  send(host,'squad',{round:solo.round});
  send(host,'veil',{round:solo.round});
  const moving=await wait(host,'state',m=>m.copy&&m.copy.x!==solo.copy.x);
  assert.deepEqual([moving.skeleton.x,moving.skeleton.y],[solo.skeleton.x,solo.skeleton.y]);
  for(const key of ['xp','talents','subclass','infiniteTalents','hiddenUntil','skills'])
    assert.ok(!(key in moving.players[0]),key);
  assert.equal(moving.bows,undefined);
  for(const command of [{type:'learn',id:'veil'},{type:'subclass',subclass:'darkArts'}]){
    send(host,command.type,{round:solo.round,branch:'archer',...command});
    assert.ok((await wait(host,'talents')).error);
  }
  send(extra,'join',{code:training.code});
  assert.equal((await wait(extra,'error')).text,'Комната не найдена');
  send(host,'leave');
  await wait(host,'left');
  send(host,'create',{capacity:2});
  const duel=await wait(host,'joined');
  assert.equal(duel.capacity,2);
  send(guest,'join',{code:duel.code});
  await wait(guest,'joined');
  send(extra,'join',{code:duel.code});
  assert.equal((await wait(extra,'error')).text,'Комната заполнена');
  send(host,'ready',{round:1});
  const ready=await wait(guest,'state',m=>m.readyCount===1);
  assert.equal(ready.stage,'ready');
  assert.deepEqual(ready.wins,{0:0,1:0});
  send(host,'leave');
  assert.equal((await wait(guest,'state',m=>m.result)).result.final,true);
  send(guest,'leave');
  await wait(guest,'left');
  send(host,'create');
  const {code}=await wait(host,'joined');
  assert.equal((await wait(host,'state')).copy,null);
  for(const ws of [guest,b,c]){
    send(ws,'join',{code});
    await wait(ws,'joined');
  }
  send(extra,'join',{code});
  assert.equal((await wait(extra,'error')).text,'Комната заполнена');
  const initial=await wait(guest,'state');
  assert.equal(initial.players.length,4);
  assert.equal(initial.copy,null);
  assert.ok(initial.players.every(p=>p.hp===20&&p.maxHp===20));
  send(host,'learn',{round:initial.round,branch:'general',id:'skill1'});
  assert.ok((await wait(host,'talents')).error);
  const upgraded=await wait(guest,'state');
  assert.equal(upgraded.players[0].damageBonus,undefined);
  assert.ok(upgraded.prep);
  send(host,'improve',{round:initial.round,key:'haste'});
  send(host,'improve',{round:initial.round,key:'speed'});
  send(host,'move',{round:initial.round,inputs:[{seq:1,x:1,y:0,ms:50}]});
  for(const ws of [host,guest,b])send(ws,'ready',{round:initial.round});
  assert.equal((await wait(guest,'state',m=>m.readyCount===3)).stage,'ready');
  send(c,'ready',{round:initial.round});
  await wait(guest,'state',m=>m.stage==='count');
  send(guest,'subclass',{round:initial.round,branch:'archer',subclass:'forest'});
  assert.ok((await wait(guest,'talents')).error);
  const combat=await wait(guest,'state',m=>!m.prep);
  send(guest,'subclass',{round:initial.round,branch:'mage',subclass:'darkArts'});
  assert.ok((await wait(guest,'talents')).error);
  send(guest,'learn',{round:initial.round,branch:'archer',id:'veil'});
  assert.ok((await wait(guest,'talents')).error);
  assert.equal(combat.players[0].ack,0);
  assert.equal(combat.players[0].speed,186);
  send(host,'move',{round:initial.round,inputs:[{seq:1,x:100,y:0,ms:50}],angle:1.25});
  const moved=await wait(guest,'state',m=>m.players[0].x>upgraded.players[0].x);
  assert.equal(moved.players[1].x,upgraded.players[1].x);
  assert.equal(moved.players[0].ack,1);
  assert.equal(moved.players[0].x,upgraded.players[0].x+9.3);
  assert.equal(moved.players[0].aim,1.25);
  send(host,'move',{round:initial.round,inputs:[{seq:1,x:100,y:0,ms:50}]});
  assert.equal((await wait(guest,'state')).players[0].x,moved.players[0].x);
  await Promise.all([host,guest,b,c].map(ws=>{send(ws,'leave');return wait(ws,'left')}));
  send(extra,'join',{code});
  assert.equal((await wait(extra,'error')).text,'Комната не найдена');
  for(const capacity of [3,4]){
    const group=[host,guest,b,extra].slice(0,capacity);
    send(host,'create',{ffa:true,capacity});
    const info=await wait(host,'joined');
    assert.equal(info.capacity,capacity);
    for(const ws of group.slice(1)){
      assert.equal((await wait(host,'state')).round,0);
      send(ws,'join',{code:info.code});
      await wait(ws,'joined');
    }
    const start=await wait(host,'state',m=>m.round===1);
    assert.equal(start.copy,null);
    assert.equal(start.players.length,capacity);
    if(capacity===3){
      start.players.forEach((p,i)=>{
        const q=start.players[(i+1)%3];
        assert.ok(Math.abs(Math.hypot(p.x-q.x,p.y-q.y)-600*Math.sqrt(3))<.001);
      });
    }
    await Promise.all(group.map(ws=>{send(ws,'leave');return wait(ws,'left')}));
  }
});
