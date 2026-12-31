// Browser-side WebRTC transport. Game rules stay in the existing room engine:
// the host bridges each data channel to a normal WebSocket room on its own
// machine, so every player receives the same messages as on a dedicated server.

const rtcDeps=()=>({
  RTCPeerConnection:globalThis.RTCPeerConnection,
  WebSocket:globalThis.WebSocket
});

export function createHostPeers({localUrl,sendSignal,deps={}}){
  const {RTCPeerConnection:RTC,WebSocket:WS}=Object.assign(rtcDeps(),deps);
  const sessions=new Map();
  let iceServers=[];
  function configure(list){
    iceServers=Array.isArray(list)?list.map(server=>({...server})):[];
  }
  function sendChannel(session,text){
    if(session.channel?.readyState==='open'){
      try{session.channel.send(text)}catch{}
    }
  }
  function closeSocket(session){
    const socket=session.socket;
    if(!socket)return;
    session.socket=null;
    socket.onopen=socket.onmessage=socket.onclose=socket.onerror=null;
    try{socket.close()}catch{}
  }
  function closeSessionByRef(session){
    if(session.closed)return;
    session.closed=true;
    closeSocket(session);
    const channel=session.channel;
    session.channel=null;
    if(channel){
      channel.onopen=channel.onmessage=channel.onclose=channel.onerror=null;
      try{channel.close()}catch{}
    }
    try{session.pc.close()}catch{}
    for(const [id,item] of sessions)if(item===session)sessions.delete(id);
  }
  function closePeer(peerId){
    const session=sessions.get(peerId);
    if(session)closeSessionByRef(session);
  }
  function sendSignalSafe(peerId,data){
    try{sendSignal(peerId,data)}catch{}
  }
  function openLocalSocket(session){
    if(session.socket||session.closed)return;
    const socket=new WS(localUrl);
    session.socket=socket;
    socket.onopen=()=>{
      for(const text of session.queue.splice(0))socket.send(text);
    };
    socket.onmessage=event=>{
      let message;
      try{message=JSON.parse(event.data)}catch{return}
      if(message.type==='list')return;
      sendChannel(session,event.data);
    };
    socket.onclose=()=>closeSessionByRef(session);
    socket.onerror=()=>{};
  }
  function setupChannel(session,channel){
    session.channel=channel;
    channel.onopen=()=>{
      openLocalSocket(session);
    };
    channel.onmessage=event=>{
      const text=typeof event.data==='string'?event.data:'';
      let message;
      try{message=JSON.parse(text)}catch{return}
      if(message?.type==='ping'){
        sendChannel(session,JSON.stringify({type:'pong',t:message.t}));
        return;
      }
      if(session.socket?.readyState===1)session.socket.send(text);
      else session.queue.push(text);
    };
    channel.onclose=()=>closeSessionByRef(session);
    channel.onerror=()=>{};
    if(channel.readyState==='open')openLocalSocket(session);
  }
  function session(peerId){
    let current=sessions.get(peerId);
    if(current)return current;
    const pc=new RTC({iceServers});
    const created={pc,channel:null,socket:null,queue:[],pending:[],remoteSet:false,closed:false};
    created.pc.onicecandidate=event=>{
      if(event.candidate&&!created.closed)sendSignalSafe(peerId,{candidate:event.candidate});
    };
    created.pc.ondatachannel=event=>setupChannel(created,event.channel);
    created.pc.onconnectionstatechange=()=>{
      if(['failed','closed'].includes(created.pc.connectionState))closeSessionByRef(created);
    };
    sessions.set(peerId,created);
    return created;
  }
  async function signal(peerId,data){
    if(!peerId||!data||typeof data!=='object')return;
    const current=session(peerId);
    try{
      if(data.description){
        await current.pc.setRemoteDescription(data.description);
        current.remoteSet=true;
        for(const candidate of current.pending.splice(0))await current.pc.addIceCandidate(candidate).catch(()=>{});
        const answer=await current.pc.createAnswer();
        await current.pc.setLocalDescription(answer);
        if(!current.closed)sendSignalSafe(peerId,{description:current.pc.localDescription});
      }else if(data.candidate){
        if(current.remoteSet)await current.pc.addIceCandidate(data.candidate).catch(()=>{});
        else current.pending.push(data.candidate);
      }
    }catch{
      closeSessionByRef(current);
    }
  }
  function peerLeft(peerId){
    closePeer(peerId);
  }
  function close(){
    for(const session of [...sessions.values()])closeSessionByRef(session);
  }
  return {configure,signal,peerLeft,close};
}

export function createGuestPeer({iceServers=[],sendSignal,onOpen,onMessage,onFail,onClose,timeoutMs=10000,deps={}}){
  const {RTCPeerConnection:RTC}=Object.assign(rtcDeps(),deps);
  let closed=false,opened=false,pc,channel,pending=[],remoteSet=false,timer;
  function shutdown(){
    clearTimeout(timer);
    timer=null;
    try{channel?.close()}catch{}
    try{pc?.close()}catch{}
  }
  function fail(reason){
    if(closed||opened)return;
    closed=true;
    shutdown();
    onFail?.(reason);
  }
  function close(){
    if(closed)return;
    closed=true;
    shutdown();
  }
  try{
    pc=new RTC({iceServers});
    channel=pc.createDataChannel('arena',{ordered:true});
    pc.onicecandidate=event=>{
      if(event.candidate&&!closed){
        try{sendSignal({candidate:event.candidate})}catch{}
      }
    };
    const check=()=>{
      if(closed)return;
      const states=[pc.iceConnectionState,pc.connectionState];
      if(states.some(state=>state==='failed'||state==='closed'))fail('connection');
    };
    pc.oniceconnectionstatechange=check;
    pc.onconnectionstatechange=check;
    channel.onopen=()=>{
      if(closed)return;
      opened=true;
      clearTimeout(timer);
      timer=null;
      onOpen?.({
        send(data){
          if(closed||channel.readyState!=='open')return;
          try{channel.send(JSON.stringify(data))}catch{}
        }
      });
    };
    channel.onmessage=event=>{
      if(closed)return;
      let message;
      try{message=JSON.parse(event.data)}catch{return}
      if(message&&typeof message==='object')onMessage?.(message);
    };
    channel.onclose=()=>{
      if(closed)return;
      const wasOpened=opened;
      closed=true;
      shutdown();
      if(wasOpened)onClose?.();
      else onFail?.('closed');
    };
    channel.onerror=()=>{};
    timer=setTimeout(()=>fail('timeout'),timeoutMs);
    (async()=>{
      const offer=await pc.createOffer();
      await pc.setLocalDescription(offer);
      if(!closed)sendSignal({description:pc.localDescription});
    })().catch(()=>fail('offer'));
  }catch{
    closed=true;
    shutdown();
    queueMicrotask(()=>onFail?.('unsupported'));
  }
  async function signal(data){
    if(closed||!pc||!data||typeof data!=='object')return;
    try{
      if(data.description){
        await pc.setRemoteDescription(data.description);
        remoteSet=true;
        for(const candidate of pending.splice(0))await pc.addIceCandidate(candidate).catch(()=>{});
      }else if(data.candidate){
        if(remoteSet)await pc.addIceCandidate(data.candidate).catch(()=>{});
        else pending.push(data.candidate);
      }
    }catch{
      fail('signal');
    }
  }
  return {signal,close,get opened(){return opened}};
}
