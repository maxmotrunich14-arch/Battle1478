import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {attachRooms} from '../rooms.js';
import {advance,reconcile} from '../src/networkMovement.js';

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
  send(host,'move',{inputs:[{seq:1,x:100,y:0,ms:50}]});
  const moved=await wait(guest,'state',m=>m.players[0].x>initial.players[0].x);
  assert.equal(moved.players[1].x,initial.players[1].x);
  assert.equal(moved.players[0].ack,1);
  assert.equal(moved.players[0].x,initial.players[0].x+9.3);
  send(host,'move',{inputs:[{seq:1,x:100,y:0,ms:50}]});
  assert.equal((await wait(guest,'state')).players[0].x,moved.players[0].x);
  const empty=wait(extra,'list',m=>!m.list.length);
  for(const ws of [host,guest,b])send(ws,'leave');
  c.close();
  await empty;
  send(extra,'join',{code});
  assert.equal((await wait(extra,'error')).text,'Комната не найдена');
});
