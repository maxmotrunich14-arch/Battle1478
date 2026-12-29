import {randomBytes} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {advance} from './src/networkMovement.js';
import {initLoot,dropBone,collect,heal,rainBones} from './src/roomLoot.js';
import {spawnRadius} from './src/duel.js';
import {beginDraw,fire,spawn,stepArrows,damage,drawCharge,spawnCopy,reviveCopy} from './src/duel.js';
import {createShooter} from './src/shooter.js';
import {weapons} from './src/units/catalog.js';
import {dodgeRules} from './src/mobility.js';
import {updateSkills} from './src/progression/skills.js';
import {finishRound,improve,preparation} from './src/ffa.js';

const capacity=4,step=1/30;
export function resetRound(room,now){
  room.round++;
  initLoot(room);
  room.start=now+(room.preparation??preparation);
  room.nextDrop=room.start+900;
  room.copy=null;
  room.arrows=[];
  room.result=null;
  if(room.ffa&&room.round===1)room.roster=Array.from(room.members,w=>w.player);
  for(const ws of room.members){
    const p=ws.player;
    p.healed=false;
    p.choice=null;
    let {x,y,aim}=spawn(room.members.size===1?0:p.id,p.name);
    if(room.ffa&&room.capacity===3){
      aim=p.id*2*Math.PI/3;
      x=-spawnRadius*Math.cos(aim);
      y=-spawnRadius*Math.sin(aim);
    }
    if(room.solo)room.copy={...spawnCopy(x,y),x:-x};
    for(const skill of p.skills.values())skill.wait=0;
    ws.archers=[];
    Object.assign(p,{x,y,aim,radius:30,facing:x>0?-1:1,hp:p.maxHp,ack:0,dodge:null,
      dodgeCooldown:0,nextShot:0,drawStarted:null,hurtFlash:0,burning:new Map(),spirits:[],guards:[],
      still:0,shieldTime:0,skillFlashes:[],summonTime:0,shadowWait:0,archerWait:0});
    ws.credit=100;
    ws.lastMove=now;
    ws.rollReady=0;
    ws.dodgeUntil=0;
    ws.pendingDraw=null;
  }
}
function updateArchers(ws,targets,step){
  const p=ws.player,w=weapons.bow;
  p.archers=[];
  for(let i=0;i<p.archerCount;i++){
    const shooter=ws.archers[i]??=createShooter(Math.random,{
      duration:w.attackInterval,damage:[w.damage,w.maxDamage],misfireChance:w.misfire/100
    });
    const x=p.x+(i-(p.archerCount-1)/2)*72,y=p.y+75;
    const dist=t=>Math.hypot(t.x-x,t.y-y);
    const enemy=targets.filter(t=>t.hp&&dist(t)<=w.reach).sort((a,b)=>dist(a)-dist(b))[0];
    const aim=enemy?Math.atan2(enemy.y-y,enemy.x-x):null;
    const shot=shooter.update(step,aim);
    p.archers.push({x,y,aim,weapon:{progress:shooter.progress,sad:shooter.sad}});
    if(shot)ws.room.arrows.push({...shot,owner:p.id,x,y,left:w.reach,pierce:1,hit:[],speed:w.arrowSpeed});
  }
}
function serialisePlayer(p){
  return {...p,progress:undefined,
    skills:[...p.skills],burning:[...p.burning].map(([target,flame])=>[target.id,flame])};
}
const clean=(text,n)=>typeof text==='string'?text.replace(/[\p{C}]/gu,'').trim().slice(0,n):'';
function send(client,message){
  if(client.readyState===WebSocket.OPEN&&client.bufferedAmount<65536)
    client.send(JSON.stringify(message));
}
// Railway and other reverse proxies can rewrite Host, so accept the public
// host they forward. Cross-site browser origins are still rejected.
export function roomOriginAllowed(req){
  const origin=req.headers.origin;
  if(!origin)return true;
  let url;
  try{url=new URL(origin)}catch{return false}
  if(url.protocol!=='https:'&&url.protocol!=='http:')return false;
  const hosts=new Set(),normalise=h=>h.replace(/:(80|443)$/,'');
  const add=value=>{
    for(const part of String(value||'').split(',')){
      const host=normalise(part.trim().toLowerCase());
      if(host)hosts.add(host);
    }
  };
  add(req.headers.host);
  add(req.headers['x-forwarded-host']);
  for(const entry of String(req.headers.forwarded||'').split(',')){
    const match=/host="?([^";,\s]+)/i.exec(entry);
    if(match)add(match[1]);
  }
  return hosts.has(normalise(url.host.toLowerCase()));
}

export function attachRooms(server,prepMs=preparation){
  const rooms=new Map();
  const sockets=new WebSocketServer({noServer:true,maxPayload:1024});
  server.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/rooms')return;
    if(!roomOriginAllowed(req))return socket.destroy();
    sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws));
  });
  function lobby(){
    const list=Array.from(rooms.values()).filter(r=>!r.solo&&!r.closed)
      .map(r=>({code:r.code,title:r.title,count:r.members.size,ffa:r.ffa,capacity:r.capacity}));
    for(const ws of sockets.clients)if(!ws.room)send(ws,{type:'list',list,capacity});
  }
  function leave(ws){
    const room=ws.room;
    if(!room)return;
    room.members.delete(ws);
    room.arrows=room.arrows.filter(a=>a.owner!==ws.player.id);
    if(room.ffa)finishRound(room,Date.now());
    else if(room.round&&room.members.size===1&&!room.result?.final){
      room.closed=true;
      room.result={final:true,text:'Соперники вышли из комнаты.'};
    }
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
        if(m.type==='talents'||m.type==='learn'){
          send(ws,{type:'talents',data:{points:0,untilPoint:0,branches:[]},error:'В PvP нет прокачки.'});
          return;
        }
        if(!ws.room.round||ws.room.result||!ws.player.hp||m.round!==ws.room.round)return;
        if(now<ws.room.start){
          if(m.type==='improve')improve(ws.room,ws.player,m.key,now);
          if(ws.room.solo&&m.type==='ready'){
            ws.room.start=now;
            ws.room.nextDrop=now+900;
          }
          return;
        }
        if(m.type==='drop')dropBone(ws.room,ws.player,m.angle,now);
        if(m.type==='heal')heal(ws.player);
        if(m.type==='draw'&&Number.isFinite(m.angle)){
          if(ws.player.dodge||now<ws.player.nextShot)ws.pendingDraw=m.angle;
          else beginDraw(ws.player,m.angle,now);
        }
        if(m.type==='cancel-draw'||m.type==='shoot'){
          ws.pendingDraw=null;
          if(m.type==='shoot')fire(ws.room,ws.player,m.angle,now);
          ws.player.drawStarted=null;
        }
        if(m.type==='aim'&&Number.isFinite(m.angle))ws.player.aim=m.angle;
        if(m.type==='move'&&Array.isArray(m.inputs)&&m.inputs.length<=8){
          // Allow packets to arrive in bursts, but bound travel by server time.
          ws.credit=Math.min(300,ws.credit+Math.max(0,now-ws.lastMove));
          ws.lastMove=now;
          for(const cmd of m.inputs){
            if(!cmd||cmd.seq!==ws.player.ack+1||!Number.isFinite(cmd.x)||
              !Number.isFinite(cmd.y)||!Number.isFinite(cmd.ms)||cmd.ms<=0)return;
            const ms=Math.min(100,cmd.ms,ws.credit);
            const roll=cmd.roll===true&&now>=ws.rollReady&&!ws.player.dodge&&
              Math.hypot(cmd.x,cmd.y)>=.05&&ms>0;
            if(roll){
              ws.pendingDraw=null;
              ws.player.drawStarted=null;
              ws.player.dodgeCooldown=0;
              ws.rollReady=now+dodgeRules.cooldown*(1-ws.player.dodgeBonus/100)*1000;
              ws.dodgeUntil=now+dodgeRules.duration*1000;
            }
            const oldX=ws.player.x,oldY=ws.player.y;
            advance(ws.player,cmd.x,cmd.y,ms,roll);
            ws.player.vx=ms?(ws.player.x-oldX)/(ms/1000):0;
            ws.player.vy=ms?(ws.player.y-oldY)/(ms/1000):0;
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
        room={code,title:clean(m.title,28)||`Арена: ${name}`,members:new Set(),round:0,arrows:[],arrowId:0};
        initLoot(room);
        room.solo=m.solo===true;
        room.ffa=!room.solo&&m.ffa===true;
        room.capacity=room.solo?1:room.ffa&&m.capacity===3?3:capacity;
        rooms.set(code,room);
      }
      if(!room||(room.solo&&m.type==='join'))return error('Комната не найдена');
      if(room.members.size>=room.capacity)return error('Комната заполнена');
      if(room.closed||room.round&&now>=room.start)return error('Матч уже начался');
      if(room.result)return error('Раунд завершён. Войдите через несколько секунд.');
      let id=0;
      while([...room.members].some(w=>w.player.id===id))id++;
      ws.player=spawn(id,name);
      ws.player.showHealth=()=>{};
      ws.player.summonTime=0;
      ws.archers=[];
      ws.rollReady=0;
      ws.room=room;
      ws.credit=100;
      ws.lastMove=now;
      room.members.add(ws);
      if(!room.round&&(room.solo||room.members.size===(room.ffa?room.capacity:2))){
        room.preparation=prepMs;
        resetRound(room,now);
        if(room.ffa)room.closed=true;
      }
      send(ws,{type:'joined',code:room.code,title:room.title,id,capacity:room.capacity,ffa:room.ffa,solo:room.solo});
      lobby();
    });
  });
  const tick=setInterval(()=>{
    const now=Date.now();
    for(const room of rooms.values()){
      if(room.result&&!room.result.final&&now>=room.result.until)resetRound(room,now);
      const prep=room.round?Math.max(0,Math.ceil((room.start-now)/1000)):0;
      const fighting=room.round&&!prep&&!room.result;
      if(fighting&&!room.closed){room.closed=true;lobby()}
      for(const ws of room.members){
        ws.player.dodgeCooldown=Math.max(0,(ws.rollReady-now)/1000);
        if(ws.player.dodge&&now>=ws.dodgeUntil)ws.player.dodge=null;
        if(!room.result&&ws.pendingDraw!=null&&beginDraw(ws.player,ws.pendingDraw,now))ws.pendingDraw=null;
        if(now-ws.lastMove>110)ws.player.vx=ws.player.vy=0;
      }
      const players=Array.from(room.members,ws=>ws.player);
      if(fighting){
        rainBones(room,now);
        collect(room,players,now);
        if(room.copy)reviveCopy(room.copy,now);
      }
      const targetsInRoom=room.copy?[...players,room.copy]:players;
      if(fighting)stepArrows(room,targetsInRoom,step,now);
      for(const p of players){
        p.drawCharge=drawCharge(p,p.drawStarted,now);
        p.recovery=Math.max(0,(p.nextShot||0)-now);
      }
      if(fighting){
        for(const ws of room.members){
          if(!ws.player.hp||!room.round)continue;
          const p=ws.player,targets=targetsInRoom.filter(other=>other!==p&&other.hp>0);
          for(const target of targets)target.hit=amount=>damage(room,target,amount,p,now);
          updateSkills(p,targets,step);
          if(room.result)break;
          updateArchers(ws,targets,step);
        }
      }
      const result=room.result?{...room.result,seconds:room.result.final?0:Math.ceil((room.result.until-now)/1000)}:null;
      const statePlayers=players.map(serialisePlayer);
      const copy=room.copy&&serialisePlayer(room.copy);
      const piles=room.loot.piles.map(({x,y,amount,born})=>({x,y,amount,age:born==null?undefined:now-born}));
      for(const arrow of room.arrows)arrow.id??=++room.arrowId;
      for(const ws of room.members)send(ws,{type:'state',players:statePlayers,round:room.round,
        arrows:room.arrows,result,copy:copy??null,piles,prep,impacts:room.impacts});
      room.impacts=undefined;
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
