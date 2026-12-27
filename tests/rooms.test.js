import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {attachRooms} from '../rooms.js';
import {advance,reconcile} from '../src/networkMovement.js';
import {spawn,beginDraw,fire,stepArrows} from '../src/duel.js';

test('Hunting bow respects range, rolls and stops the round on first death',()=>{
  const room={arrows:[]},a=spawn(0,'A'),b=spawn(1,'B'),c=spawn(2,'C');
  assert.equal(a.x,-b.x);
  c.x=c.y=0;
  const players=[a,b,c];
  beginDraw(a,0,10);
  fire(room,a,0,2010,()=>.5);
  assert.equal(room.arrows.length,1);
  stepArrows(room,players,2,4010);
  assert.deepEqual(players.map(p=>p.hp),[100,100,95]);
  b.x=50;b.hp=5;
  advance(c,1,0,10,true);
  assert.ok(c.dodge);
  beginDraw(a,0,5000);
  fire(room,a,0,7000,()=>.5);
  stepArrows(room,players,2,9000);
  assert.deepEqual(players.map(p=>p.hp),[100,0,95]);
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
  assert.equal(room.arrows[0].damage,2.5);
  assert.equal(beginDraw(p,0,3000),true);
  fire(room,p,0,5000,()=>0);
  assert.equal(room.arrows[1].damage,1);
  assert.equal(beginDraw(p,0,6999),false);
  assert.equal(beginDraw(p,0,7000),true);
});

test('Piercing arrows count each target once across frames and trigger fire talents',()=>{
  const room={arrows:[]},a=spawn(0,'A'),b=spawn(1,'B'),c=spawn(2,'C');
  a.traits.burn=2;
  a.damageBonus=1;
  b.x=-500;c.x=-200;c.y=0;
  beginDraw(a,0,0);
  fire(room,a,0,2000,()=>.5);
  for(let i=0;i<40;i++)stepArrows(room,[a,b,c],1/30,2000+i*33);
  assert.deepEqual([b.hp,c.hp],[94,94]);
  assert.equal(a.burning.size,2);
});

test('Delayed snapshots preserve local movement and do not replay acknowledged steps',()=>{
  const body={x:0,y:0,radius:30,facing:1};
  const pending=[{seq:1,x:1,y:0,ms:50},{seq:2,x:0,y:1,ms:50}];
  advance(body,1,0,50);
  assert.equal(body.x,9.3);
  reconcile(body,{x:0,y:0,facing:1,ack:0},pending);
  assert.deepEqual([body.x,body.y],[9.3,9.3]);
  reconcile(body,{x:9.3,y:0,facing:1,ack:1},pending);
  assert.deepEqual([body.x,body.y],[9.3,9.3]);
  reconcile(body,{x:9.3,y:9.3,facing:1,ack:2},pending);
  assert.equal(pending.length,0);
  assert.deepEqual([body.x,body.y],[9.3,9.3]);
});

test('Rooms synchronize movement, enforce capacity and remove empty rooms',{timeout:5000},async t=>{
  const server=createServer();
  attachRooms(server);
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
  send(host,'create');
  const {code}=await wait(host,'joined');
  for(const ws of [guest,b,c]){
    send(ws,'join',{code});
    await wait(ws,'joined');
  }
  send(extra,'join',{code});
  assert.equal((await wait(extra,'error')).text,'Комната заполнена');
  const initial=await wait(guest,'state');
  assert.equal(initial.players.length,4);
  send(host,'talents');
  const catalog=await wait(host,'talents');
  assert.equal(catalog.data.points,1);
  assert.ok(catalog.data.branches.find(b=>b.id==='general').nodes.some(n=>n.id==='skill1'&&n.state==='ready'));
  send(host,'learn',{round:initial.round,branch:'general',id:'skill1'});
  const learned=await wait(host,'talents',m=>m.learned==='skill1');
  assert.equal(learned.data.stats.damage,1);
  const upgraded=await wait(guest,'state',m=>m.players[0].damageBonus===1);
  send(host,'move',{round:initial.round,inputs:[{seq:1,x:100,y:0,ms:50}]});
  const moved=await wait(guest,'state',m=>m.players[0].x>upgraded.players[0].x);
  assert.equal(moved.players[1].x,upgraded.players[1].x);
  assert.equal(moved.players[0].ack,1);
  assert.equal(moved.players[0].x,upgraded.players[0].x+9.3);
  send(host,'move',{round:initial.round,inputs:[{seq:1,x:100,y:0,ms:50}]});
  assert.equal((await wait(guest,'state')).players[0].x,moved.players[0].x);
  const empty=wait(extra,'list',m=>!m.list.length);
  for(const ws of [host,guest,b])send(ws,'leave');
  c.close();
  await empty;
  send(extra,'join',{code});
  assert.equal((await wait(extra,'error')).text,'Комната не найдена');
});
