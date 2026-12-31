import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {attachRooms,roomOriginAllowed} from '../rooms.js';

async function fixture(t,{iceServers=[{urls:'stun:test.invalid'}]}={}){
  const server=createServer();
  attachRooms(server,120,{countMs:120,iceServers});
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
  const wait=(ws,type,match=()=>true)=>new Promise(resolve=>{
    function read(data){
      const m=JSON.parse(data);
      if(m.type!==type||!match(m))return;
      ws.off('message',read);
      resolve(m);
    }
    ws.on('message',read);
  });
  const send=(ws,data)=>ws.send(JSON.stringify(data));
  return {connect,wait,send};
}

test('Local host rooms accept the public code and reject collisions',async t=>{
  const {connect,wait,send}=await fixture(t);
  const host=await connect();
  send(host,{type:'create',name:'Хост',code:'ABC123',capacity:2});
  const joined=await wait(host,'joined');
  assert.equal(joined.code,'ABC123');
  const other=await connect();
  send(other,{type:'create',name:'Другой',code:'ABC123'});
  assert.match((await wait(other,'error')).text,/занят/);
});

test('Hosted rooms are listed, relay signals and fall back to the server room',async t=>{
  const {connect,wait,send}=await fixture(t);
  const host=await connect();
  const guest=await connect();
  const observer=await connect();

  const hostedPromise=wait(host,'hosted');
  send(host,{type:'host-open',name:'Хост',title:'Двор',capacity:2});
  const hosted=await hostedPromise;
  assert.equal(hosted.capacity,2);
  assert.deepEqual(hosted.iceServers,[{urls:'stun:test.invalid'}]);
  const listed=await wait(observer,'list',m=>m.list.some(r=>r.code===hosted.code));
  const row=listed.list.find(r=>r.code===hosted.code);
  assert.deepEqual(row,{code:hosted.code,title:'Двор',count:1,ffa:false,capacity:2,hosted:true});

  const guestJoin=Promise.all([wait(guest,'host-joined'),wait(host,'peer-joined')]);
  send(guest,{type:'host-join',code:hosted.code,name:'Гость'});
  const [guestInfo,peerJoined]=await guestJoin;
  assert.equal(guestInfo.code,hosted.code);
  assert.equal(peerJoined.peerId,guestInfo.peerId);
  assert.equal(peerJoined.name,'Гость');

  const offer={description:{type:'offer',sdp:'x'.repeat(3000)}};
  const toHost=wait(host,'signal',m=>m.from===guestInfo.peerId);
  send(guest,{type:'signal',to:'host',data:offer});
  assert.deepEqual((await toHost).data,offer);
  const answer={description:{type:'answer',sdp:'y'.repeat(3000)}};
  const toGuest=wait(guest,'signal',m=>m.from==='host');
  send(host,{type:'signal',to:guestInfo.peerId,data:answer});
  assert.deepEqual((await toGuest).data,answer);

  const pong=wait(guest,'pong');
  send(guest,{type:'ping',t:12345});
  assert.equal((await pong).t,12345);

  const locked=wait(observer,'list',m=>!m.list.some(r=>r.code===hosted.code));
  send(host,{type:'host-lock',code:hosted.code});
  assert.ok(!(await locked).list.some(r=>r.code===hosted.code));
  const late=await connect();
  const lateError=wait(late,'error');
  send(late,{type:'host-join',code:hosted.code,name:'Поздний'});
  assert.equal((await lateError).text,'Матч уже начался');

  const fallbacks=Promise.all([
    wait(host,'host-fallback'),wait(guest,'host-fallback'),
    wait(host,'joined'),wait(guest,'joined'),
    wait(observer,'list',m=>m.list.some(r=>r.code===hosted.code&&!r.hosted&&r.count===2))
  ]);
  send(host,{type:'host-fallback',code:hosted.code});
  const [hostFallback,guestFallback,hostJoined,guestJoined,normal]=await fallbacks;
  assert.equal(hostFallback.code,hosted.code);
  assert.equal(guestFallback.code,hosted.code);
  assert.equal(hostJoined.code,hosted.code);
  assert.equal(guestJoined.code,hosted.code);
  assert.equal(guestJoined.id,1);
  const promoted=normal.list.find(r=>r.code===hosted.code);
  assert.equal(promoted.hosted,undefined);
  assert.equal(promoted.count,2);

  const state=await wait(guest,'state',m=>m.players.length===2);
  assert.deepEqual(state.players.map(p=>p.name),['Хост','Гость']);
  const fighting=wait(guest,'state',m=>m.players.length===2&&!m.stage);
  send(host,{type:'ready',round:state.round});
  send(guest,{type:'ready',round:state.round});
  const live=await fighting;
  const moved=wait(guest,'state',m=>m.players[1].ack===1);
  send(guest,{type:'move',round:live.round,inputs:[{seq:1,x:1,y:0,ms:50}]});
  await moved;
});

test('Leaving hosted guests notify the host and closing the host returns guests to the lobby',async t=>{
  const {connect,wait,send}=await fixture(t);
  const host=await connect();
  const guest=await connect();
  const second=await connect();
  const hostedPromise=wait(host,'hosted');
  send(host,{type:'host-open',name:'Хост',capacity:4});
  const {code}=await hostedPromise;

  const firstJoin=wait(host,'peer-joined');
  send(guest,{type:'host-join',code,name:'Гость'});
  const guestInfo=await wait(guest,'host-joined');
  await firstJoin;

  const left=wait(host,'peer-left');
  const guestLeft=wait(guest,'left');
  send(guest,{type:'host-leave'});
  assert.equal((await left).peerId,guestInfo.peerId);
  await guestLeft;

  const secondPeer=wait(host,'peer-joined');
  const secondJoined=wait(second,'host-joined');
  send(second,{type:'host-join',code,name:'Второй'});
  await secondJoined;
  await secondPeer;

  const closed=wait(second,'host-closed');
  const list=wait(second,'list');
  send(host,{type:'host-close',code});
  assert.match((await closed).text,/Хост закрыл/);
  assert.ok(!(await list).list.some(r=>r.code===code));
});

test('Loopback client origins can reach the lobby WebSocket',()=>{
  const check=origin=>roomOriginAllowed({headers:{host:'arena.up.railway.app',origin}});
  assert.equal(check('http://127.0.0.1:31479'),true);
  assert.equal(check('http://localhost:5173'),true);
  assert.equal(check('https://localhost'),true);
  assert.equal(check('http://127.0.0.1.evil.example'),false);
  assert.equal(check('https://evil.example'),false);
});
