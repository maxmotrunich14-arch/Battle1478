import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {createHostPeers,createGuestPeer} from '../src/p2p.js';

class FakeChannel{
  constructor(){
    this.readyState='connecting';
    this.sent=[];
    this.onopen=this.onmessage=this.onclose=this.onerror=null;
  }
  send(text){this.sent.push(text)}
  close(){
    if(this.readyState==='closed')return;
    this.readyState='closed';
    this.onclose?.();
  }
  open(){
    this.readyState='open';
    this.onopen?.();
  }
  receive(data){
    this.onmessage?.({data:typeof data==='string'?data:JSON.stringify(data)});
  }
  parsed(){return this.sent.map(text=>JSON.parse(text))}
}

function fakeRtcFactory(){
  const instances=[];
  class FakePC{
    constructor(config){
      this.config=config;
      this.iceConnectionState='new';
      this.connectionState='new';
      this.localDescription=null;
      this.remoteDescription=null;
      this.candidates=[];
      this.closed=false;
      this.onicecandidate=this.ondatachannel=this.onconnectionstatechange=this.oniceconnectionstatechange=null;
      instances.push(this);
    }
    createDataChannel(){
      this.channel=new FakeChannel();
      return this.channel;
    }
    async createOffer(){return {type:'offer',sdp:'offer'}}
    async createAnswer(){return {type:'answer',sdp:'answer'}}
    async setLocalDescription(description){this.localDescription={...description}}
    async setRemoteDescription(description){this.remoteDescription={...description}}
    async addIceCandidate(candidate){this.candidates.push(candidate)}
    close(){
      this.closed=true;
      this.connectionState='closed';
      this.iceConnectionState='closed';
    }
  }
  return {FakePC,instances};
}

function fakeWebSocketFactory(){
  const sockets=[];
  class FakeWS{
    constructor(url){
      this.url=url;
      this.readyState=0;
      this.sent=[];
      this.onopen=this.onmessage=this.onclose=this.onerror=null;
      sockets.push(this);
    }
    send(text){
      if(this.readyState!==1)throw new Error('socket not open');
      this.sent.push(text);
    }
    close(){
      if(this.readyState===3)return;
      this.readyState=3;
      this.onclose?.();
    }
    open(){
      this.readyState=1;
      this.onopen?.();
    }
    receive(message){
      this.onmessage?.({data:typeof message==='string'?message:JSON.stringify(message)});
    }
    parsed(){return this.sent.map(text=>JSON.parse(text))}
  }
  return {FakeWS,sockets};
}

test('Host peers bridge a data channel to the local room socket and answer pings',async()=>{
  const {FakePC,instances}=fakeRtcFactory();
  const {FakeWS,sockets}=fakeWebSocketFactory();
  const signals=[];
  const host=createHostPeers({
    localUrl:'ws://127.0.0.1:31479/rooms',
    sendSignal:(peerId,data)=>signals.push({peerId,data}),
    deps:{RTCPeerConnection:FakePC,WebSocket:FakeWS}
  });
  host.configure([{urls:'stun:example.test'}]);

  await host.signal('peer-1',{description:{type:'offer',sdp:'guest-offer'}});
  assert.equal(instances.length,1);
  assert.deepEqual(instances[0].config.iceServers,[{urls:'stun:example.test'}]);
  assert.equal(instances[0].remoteDescription.sdp,'guest-offer');
  assert.equal(instances[0].localDescription.type,'answer');
  assert.equal(signals.at(-1).peerId,'peer-1');
  assert.equal(signals.at(-1).data.description.type,'answer');

  const channel=new FakeChannel();
  instances[0].ondatachannel({channel});
  channel.receive({type:'join',name:'Guest',code:'ABC123'});
  assert.equal(sockets.length,0);
  channel.open();
  assert.equal(sockets.length,1);
  assert.equal(sockets[0].url,'ws://127.0.0.1:31479/rooms');
  channel.receive({type:'ping',t:42});
  assert.deepEqual(channel.parsed(),[{type:'pong',t:42}]);
  assert.deepEqual(sockets[0].sent,[]);
  sockets[0].open();
  assert.deepEqual(sockets[0].parsed(),[{type:'join',name:'Guest',code:'ABC123'}]);

  sockets[0].receive({type:'list',list:[{code:'OTHER'}]});
  assert.equal(channel.parsed().length,1);
  sockets[0].receive({type:'joined',code:'ABC123',id:0});
  assert.deepEqual(channel.parsed().at(-1),{type:'joined',code:'ABC123',id:0});

  channel.receive({type:'move',round:1,inputs:[]});
  assert.deepEqual(sockets[0].parsed().at(-1),{type:'move',round:1,inputs:[]});

  instances[0].onicecandidate({candidate:{candidate:'candidate-1'}});
  assert.deepEqual(signals.at(-1).data,{candidate:{candidate:'candidate-1'}});

  host.peerLeft('peer-1');
  assert.equal(instances[0].closed,true);
  assert.equal(sockets[0].readyState,3);
  host.close();
});

test('Host peers queue channel traffic while the local socket is offline',async()=>{
  const {FakePC,instances}=fakeRtcFactory();
  const {FakeWS,sockets}=fakeWebSocketFactory();
  const host=createHostPeers({
    localUrl:'ws://127.0.0.1:31479/rooms',
    sendSignal:()=>{},
    deps:{RTCPeerConnection:FakePC,WebSocket:FakeWS}
  });
  const channel=new FakeChannel();
  const signaling=host.signal('peer-1',{description:{type:'offer',sdp:'offer'}});
  await signaling;
  instances[0].ondatachannel({channel});
  channel.open();
  assert.equal(sockets.length,1);
  assert.equal(sockets[0].readyState,0);
  channel.receive({type:'ready',round:1});
  channel.receive({type:'move',round:1,inputs:[]});
  assert.deepEqual(sockets[0].parsed(),[]);
  channel.receive({type:'ping',t:7});
  assert.deepEqual(channel.parsed(),[{type:'pong',t:7}]);
  sockets[0].open();
  assert.deepEqual(sockets[0].parsed(),[
    {type:'ready',round:1},
    {type:'move',round:1,inputs:[]}
  ]);
  host.close();
});

test('Guest peer creates an offer, exchanges signals and opens game traffic',async()=>{
  const {FakePC,instances}=fakeRtcFactory();
  const signals=[];
  const opened=[];
  const messages=[];
  let failures=0,closes=0;
  const guest=createGuestPeer({
    iceServers:[{urls:'stun:example.test'}],
    sendSignal:data=>signals.push(data),
    onOpen:transport=>opened.push(transport),
    onMessage:message=>messages.push(message),
    onFail:()=>failures++,
    onClose:()=>closes++,
    timeoutMs:500,
    deps:{RTCPeerConnection:FakePC}
  });
  assert.equal(instances.length,1);
  assert.deepEqual(instances[0].config.iceServers,[{urls:'stun:example.test'}]);
  await delay(0);
  assert.equal(signals.length,1);
  assert.equal(signals[0].description.type,'offer');

  await guest.signal({candidate:{candidate:'early'}});
  assert.deepEqual(instances[0].candidates,[]);
  await guest.signal({description:{type:'answer',sdp:'host-answer'}});
  assert.equal(instances[0].remoteDescription.sdp,'host-answer');
  assert.deepEqual(instances[0].candidates,[{candidate:'early'}]);
  await guest.signal({candidate:{candidate:'later'}});
  assert.deepEqual(instances[0].candidates,[{candidate:'early'},{candidate:'later'}]);

  instances[0].onicecandidate({candidate:{candidate:'local-ice'}});
  assert.deepEqual(signals.at(-1),{candidate:{candidate:'local-ice'}});

  const channel=instances[0].channel;
  channel.open();
  assert.equal(opened.length,1);
  assert.equal(guest.opened,true);
  opened[0].send({type:'join',name:'Guest'});
  assert.deepEqual(channel.parsed().at(-1),{type:'join',name:'Guest'});
  channel.receive({type:'state',round:1});
  assert.deepEqual(messages,[{type:'state',round:1}]);
  assert.equal(failures,0);
  channel.receive('not json');

  channel.close();
  assert.equal(closes,1);
  assert.equal(instances[0].closed,true);
});

test('Guest peer reports failed connections before opening',async()=>{
  const {FakePC,instances}=fakeRtcFactory();
  const failures=[];
  const guest=createGuestPeer({
    sendSignal:()=>{},
    onFail:reason=>failures.push(reason),
    deps:{RTCPeerConnection:FakePC}
  });
  await delay(0);
  instances[0].connectionState='failed';
  instances[0].onconnectionstatechange();
  await delay(0);
  assert.deepEqual(failures,['connection']);
  assert.equal(guest.opened,false);
  assert.equal(instances[0].closed,true);
});

test('Guest peer times out when a direct connection cannot be established',async()=>{
  const {FakePC,instances}=fakeRtcFactory();
  const failures=[];
  const guest=createGuestPeer({
    sendSignal:()=>{},
    onFail:reason=>failures.push(reason),
    timeoutMs:15,
    deps:{RTCPeerConnection:FakePC}
  });
  await delay(0);
  await delay(40);
  assert.deepEqual(failures,['timeout']);
  assert.equal(guest.opened,false);
  assert.equal(instances[0].closed,true);
});

test('Guest peer reports missing WebRTC support asynchronously',async()=>{
  const failures=[];
  const guest=createGuestPeer({
    sendSignal:()=>{},
    onFail:reason=>failures.push(reason),
    deps:{RTCPeerConnection:class{constructor(){throw new Error('unsupported')}}}
  });
  assert.equal(guest.opened,false);
  await Promise.resolve();
  assert.deepEqual(failures,['unsupported']);
});
