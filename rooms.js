import {randomBytes} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {advance} from './src/networkMovement.js';

const capacity=4,step=1/30;
const clean=(text,n)=>typeof text==='string'?text.replace(/[\p{C}]/gu,'').trim().slice(0,n):'';
function send(client,message){
  if(client.readyState===WebSocket.OPEN&&client.bufferedAmount<65536)
    client.send(JSON.stringify(message));
}

export function attachRooms(server){
  const rooms=new Map();
  const sockets=new WebSocketServer({noServer:true,maxPayload:1024});
  server.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/rooms')return;
    if(req.headers.origin&&!['https://','http://'].some(p=>req.headers.origin===p+req.headers.host))
      return socket.destroy();
    sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws));
  });
  function lobby(){
    const list=Array.from(rooms.values(),r=>({code:r.code,title:r.title,count:r.members.size}));
    for(const ws of sockets.clients)if(!ws.room)send(ws,{type:'list',list,capacity});
  }
  function leave(ws){
    const room=ws.room;
    if(!room)return;
    room.members.delete(ws);
    if(!room.members.size)rooms.delete(room.code);
    ws.room=null;
    ws.player=null;
    send(ws,{type:'left'});
    lobby();
  }
  sockets.on('connection',ws=>{
    ws.alive=true;
    ws.on('pong',()=>ws.alive=true);
    ws.on('error',()=>ws.terminate());
    ws.on('close',()=>leave(ws));
    let budget=60,last=Date.now();
    lobby();
    ws.on('message',data=>{
      const now=Date.now();
      budget=Math.min(60,budget+(now-last)*.04)-1;
      last=now;
      if(budget<0)return ws.close(1008);
      let m;
      try{m=JSON.parse(data)}catch{return}
      if(!m||typeof m!=='object')return;
      if(m.type==='leave')return leave(ws);
      if(ws.room){
        if(m.type==='move'&&Array.isArray(m.inputs)&&m.inputs.length<=8){
          // Allow packets to arrive in bursts, but bound travel by server time.
          ws.credit=Math.min(300,ws.credit+Math.max(0,now-ws.lastMove));
          ws.lastMove=now;
          for(const cmd of m.inputs){
            if(!cmd||cmd.seq!==ws.player.ack+1||!Number.isFinite(cmd.x)||
              !Number.isFinite(cmd.y)||!Number.isFinite(cmd.ms)||cmd.ms<=0)return;
            const ms=Math.min(100,cmd.ms,ws.credit);
            advance(ws.player,cmd.x,cmd.y,ms);
            ws.credit-=ms;
            ws.player.ack=cmd.seq;
          }
        }
        return;
      }
      const error=text=>send(ws,{type:'error',text});
      if(!['create','join'].includes(m.type))return;
      const name=clean(m.name,16);
      if(!name)return error('Введите имя игрока');
      let room=rooms.get(m.code);
      if(m.type==='create'){
        if(rooms.size>=100)return error('Сервер заполнен');
        let code;
        do{code=randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
        room={code,title:clean(m.title,28)||`Арена: ${name}`,members:new Set()};
        rooms.set(code,room);
      }
      if(!room)return error('Комната не найдена');
      if(room.members.size>=capacity)return error('Комната заполнена');
      let id=0;
      while([...room.members].some(w=>w.player.id===id))id++;
      ws.player={id,name,x:id%2?80:-80,y:id<2?-60:60,radius:30,facing:id%2?-1:1,ack:0};
      ws.room=room;
      ws.credit=100;
      ws.lastMove=now;
      room.members.add(ws);
      send(ws,{type:'joined',code:room.code,title:room.title,id,capacity});
      lobby();
    });
  });
  const tick=setInterval(()=>{
    for(const room of rooms.values()){
      const players=Array.from(room.members,ws=>ws.player);
      for(const ws of room.members)send(ws,{type:'state',players});
    }
  },1000*step);
  const heartbeat=setInterval(()=>{
    for(const ws of sockets.clients){
      if(!ws.alive)ws.terminate();
      else{ws.alive=false;ws.ping()}
    }
  },15000);
  server.once('close',()=>{
    clearInterval(tick);
    clearInterval(heartbeat);
    for(const ws of sockets.clients)ws.terminate();
    sockets.close();
  });
}
