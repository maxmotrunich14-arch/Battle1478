import {randomBytes} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {advance} from './src/networkMovement.js';
import {initLoot,dropBone,collect,heal,rainBones} from './src/roomLoot.js';
import {spawnRadius} from './src/duel.js';
import {trainingSkeleton,stepSkeleton,skeletonState} from './src/trainingSkeleton.js';
import {beginDraw,fire,spawn,stepArrows,damage,drawCharge,spawnCopy,reviveCopy} from './src/duel.js';
import {createShooter} from './src/shooter.js';
import {weapons} from './src/units/catalog.js';
import {dodgeRules} from './src/mobility.js';
import {updateSkills} from './src/progression/skills.js';
import {finishRound,rewardRound,rounds,preparation} from './src/ffa.js';
import {learn,hasTalent,effectOf,schools,summon,revealNearby,stepBows,shadowStrike,volley,orb,ward,nova} from './src/darkTalents.js';
import {stepTrainingBot} from './src/trainingBot.js';
import {activate,pulse,flee,magicState,vision} from './src/arenaMagic.js';
import {prepare,phase,checkReady,arenaRounds,track,visiblePlayer,skipUpgrade} from './src/arenaRounds.js';
import {heroSchools,heroSubclasses} from './src/heroTree.js';

function combatants(room){
  const list=Array.from(room.members,w=>w.player);
  if(room.copy)list.push(room.copy);
  if(room.skeleton?.hp)list.push(room.skeleton);
  return list;
}

const capacity=4,step=1/30;
export function resetRound(room,now){
  room.round++;
  initLoot(room);
  room.start=now+(room.preparation??preparation);
  if(!room.ffa)prepare(room);
  room.nextDrop=room.start+900;
  room.copy=null;
  room.arrows=[];
  room.bows=[];room.clouds=[];room.novas=[];
  room.result=null;
  if(room.ffa&&room.round===1)room.roster=Array.from(room.members,w=>w.player);
  for(const ws of room.members){
    const p=ws.player;
    p.healed=false;
    Object.assign(p,{hiddenUntil:0,squadReady:0,vx:0,vy:0,wardUntil:0,wardReady:0,volleyReady:0,orbReady:0,
      novaReady:0,shadowReady:0,leechReady:0,echoCount:0,hexUntil:0});
    let {x,y,aim}=spawn(room.members.size===1?0:p.id,p.name);
    if(room.ffa&&room.capacity===3){
      aim=p.id*2*Math.PI/3;
      x=-spawnRadius*Math.cos(aim);
      y=-spawnRadius*Math.sin(aim);
    }
    if(room.solo){
      room.copy={...spawnCopy(x,y),x:-350,y:-350};
      room.skeleton=trainingSkeleton(x,y);
    }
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
  return {...p,progress:undefined,preyMarks:undefined,orbit:undefined,wave:undefined,fleeAngle:undefined,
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

export function attachRooms(server,prepMs=preparation,{upgradeMs=10000,countMs=3000}={}){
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
    room.ready?.delete(ws);
    ws.trail=undefined;
    ws.sentMarks=0;
    if(room.members.size>1)checkReady(room,Date.now());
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
        if(m.type==='talents'){
          send(ws,{type:'talents',data:{points:ws.player.xp,branches:schools}});
          return;
        }
        if(!ws.room.round||ws.room.result||!ws.player.hp||m.round!==ws.room.round)return;
        const stage=phase(ws.room,now);
        if(m.type==='training-toggle'&&ws.room.solo&&stage==='ready'&&['talents','bones'].includes(m.resource)){
          const key=m.resource==='talents'?'infiniteTalents':'infiniteBones';
          ws.player[key]=!ws.player[key];
          return;
        }
        if(!ws.room.ffa&&['learn','subclass'].includes(m.type)&&stage!=='upgrade'){
          send(ws,{type:'talents',error:'Таланты доступны только между раундами.'});
          return;
        }
        if(stage&&!(stage==='upgrade'&&['learn','subclass'].includes(m.type))){
          if(stage==='ready'&&m.type==='ready'){
            ws.room.ready.add(ws);
            if(checkReady(ws.room,now))lobby();
          }else if(m.type==='skip-upgrade'&&ws.room.solo)skipUpgrade(ws.room,now);
          else if(m.type==='learn'||m.type==='subclass')send(ws,{type:'talents',error:'Сейчас прокачка недоступна.'});
          return;
        }
        if(m.type==='blind'&&!ws.room.ffa&&hasTalent(ws.player,'blind')){
          if(!(ws.player.blindReady>now))ws.player.blindArmed=true;
          return;
        }
        if(m.type==='subclass'){
          if(!heroSchools.includes(m.branch)||heroSubclasses[m.branch]!==m.subclass||
             !learn(ws.player,m.branch,null)){
            send(ws,{type:'talents',error:'Подкласс недоступен.'});
          }else{
            ws.player.subclass=m.subclass;
            if(!ws.room.ffa)ws.player.level=Math.max(1,ws.player.level);
          }
          return;
        }
        if(m.type==='learn'){
          if(!ws.player.subclass||ws.player.branch!==m.branch||!m.id||!learn(ws.player,m.branch,m.id))
            send(ws,{type:'talents',error:'Талант недоступен.'});
          return;
        }
        if(now<ws.room.start)return;
        if(m.type==='night'||m.type==='sentinels'){
          activate(ws.player,m.type,now);
          return;
        }
        if(m.type==='finish-training'&&ws.room.solo&&!ws.room.skeleton?.hp){
          ws.room.result={winner:ws.player.id,text:'Скелет побеждён.',final:ws.room.round>=arenaRounds,until:now+4000};
          rewardRound(ws.room);
          return;
        }
        if(m.type==='squad'){
          if(!summon(ws.room,ws.player,combatants(ws.room),now))send(ws,{type:'notice',text:'Нет доступной цели или места для трёх луков.'});
          return;
        }
        const veil=effectOf(ws.player,'veil');
        if(m.type==='veil'&&veil&&now>=ws.rollReady){
          ws.pendingDraw=ws.player.drawStarted=null;
          ws.rollReady=now+veil.cooldown;
          ws.player.hiddenUntil=now+veil.duration;
          ws.room.clouds.push({x:ws.player.x,y:ws.player.y,start:now});
          revealNearby(ws.player,combatants(ws.room),now);
          return;
        }
        if(m.type==='ward'){
          ward(ws.player,now);
          return;
        }
        if(m.type==='volley'&&Number.isFinite(m.angle)){
          volley(ws.room,ws.player,m.angle,now);
          return;
        }
        if(m.type==='orb'&&Number.isFinite(m.angle)){
          orb(ws.room,ws.player,m.angle,now);
          return;
        }
        if(m.type==='nova'){
          const cast=nova(ws.room,ws.player,combatants(ws.room),now);
          for(const target of cast?.victims??[]){
            const hp=target.hp;
            damage(ws.room,target,cast.damage,ws.player,now);
            if(target.hp<hp){
              ws.room.impactId=(ws.room.impactId??0)+1;
              (ws.room.impacts??=[]).push({x:target.x,y:target.y-10,footX:target.x,footY:target.y+28,
                angle:Math.atan2(target.y-ws.player.y,target.x-ws.player.x),seed:ws.room.impactId,
                targetId:target.id,bone:target.skeleton,damage:hp-target.hp,lethal:target.hp===0});
            }
            if(ws.room.result)break;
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
            if(ws.player.fearUntil>now){
              ws.player.ack=cmd.seq;
              ws.credit-=ms;
              continue;
            }
            const roll=!hasTalent(ws.player,'veil')&&cmd.roll===true&&now>=ws.rollReady&&!ws.player.dodge&&
              Math.hypot(cmd.x,cmd.y)>=.05&&ms>0;
            if(roll){
              pulse(ws.player,combatants(ws.room),now);
              ws.pendingDraw=null;
              ws.player.drawStarted=null;
              ws.player.dodgeCooldown=0;
              ws.rollReady=now+dodgeRules.cooldown*(1-ws.player.dodgeBonus/100)*1000;
              ws.dodgeUntil=now+dodgeRules.duration*1000;
            }
            const oldX=ws.player.x,oldY=ws.player.y;
            advance(ws.player,cmd.x,cmd.y,ms,roll);
            if(ws.player.hiddenUntil)revealNearby(ws.player,combatants(ws.room),now);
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
        room={code,title:clean(m.title,28)||`Арена: ${name}`,members:new Set(),round:0,arrows:[],arrowId:0,bows:[],clouds:[]};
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
      if(!room.ffa)ws.player.arenaMode=true;
      if(room.solo)ws.player.xp=3;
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
        room.upgradeMs=upgradeMs;room.countMs=countMs;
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
      const stage=phase(room,now);
      const prep=stage==='ready'?1:stage==='upgrade'?Math.ceil((room.countAt-now)/1000):
        room.round&&Number.isFinite(room.start)?Math.max(0,Math.ceil((room.start-now)/1000)):0;
      const fighting=room.round&&!prep&&!room.result;
      if(fighting&&!room.closed){room.closed=true;lobby()}
      for(const ws of room.members){
        if(fighting&&!room.ffa&&ws.player.hp)track(ws,now);
        ws.player.dodgeCooldown=Math.max(0,(ws.rollReady-now)/1000);
        if(ws.player.dodge&&now>=ws.dodgeUntil)ws.player.dodge=null;
        if(!room.result&&ws.pendingDraw!=null&&beginDraw(ws.player,ws.pendingDraw,now))ws.pendingDraw=null;
        if(now-ws.lastMove>110)ws.player.vx=ws.player.vy=0;
        if(fighting&&!room.ffa)flee(ws.player,now,step);
      }
      const players=Array.from(room.members,ws=>ws.player);
      if(fighting){
        rainBones(room,now);
        collect(room,players,now);
        if(room.copy){
          reviveCopy(room.copy,now);
          if(!flee(room.copy,now,step))stepTrainingBot(room.copy,step);
          flee(room.skeleton,now,step);
        }
      }
      const targetsInRoom=combatants(room);
      for(const p of players)revealNearby(p,targetsInRoom,now);
      room.clouds=room.clouds.filter(v=>now-v.start<900);
      room.novas=(room.novas??[]).filter(v=>now-v.start<650);
      if(fighting)stepBows(room,targetsInRoom,now);
      if(fighting)for(const p of players)shadowStrike(room,p,targetsInRoom,now);
      if(fighting)stepArrows(room,targetsInRoom,step,now);
      for(const p of players){
        p.drawCharge=drawCharge(p,p.drawStarted,now);
        p.recovery=Math.max(0,(p.nextShot||0)-now);
      }
      if(fighting){
        for(const ws of room.members){
          if(!ws.player.hp||!room.round)continue;
          const p=ws.player,targets=targetsInRoom.filter(other=>other!==p&&other.hp>0&&!other.hiddenUntil);
          for(const target of targets)target.hit=amount=>damage(room,target,amount,p,now);
          updateSkills(p,targets,step);
          if(room.result)break;
          updateArchers(ws,targets,step);
        }
      }
      const result=room.result?{...room.result,seconds:room.result.final?0:Math.ceil((room.result.until-now)/1000)}:null;
      const waitsFor=p=>{
        const left=until=>until>now?Math.ceil((until-now)/1000):0;
        return {night:left(p.nightReady),sentinels:left(p.sentinelsReady),squad:left(p.squadReady),ward:left(p.wardReady),volley:left(p.volleyReady),
          orb:left(p.orbReady),nova:left(p.novaReady),shadow:left(p.shadowReady)};
      };
      const statePlayers=players.map(p=>{
        const waits=waitsFor(p);
        return {...serialisePlayer(p),...(!room.ffa&&magicState(p,now)),invisible:p.hiddenUntil>now,squadWait:waits.squad,waits,
          hexed:p.hexUntil>now,warded:p.wardUntil>now};
      });
      const copy=room.copy&&{...serialisePlayer(room.copy),...magicState(room.copy,now)};
      const skeleton=skeletonState(room.skeleton);
      if(skeleton)Object.assign(skeleton,magicState(room.skeleton,now));
      const night=Math.max(0,...statePlayers.map(p=>p.night||0));
      const piles=room.loot.piles.map(({x,y,amount,born,remains})=>({x,y,amount,remains,age:born==null?undefined:now-born}));
      for(const arrow of room.arrows)arrow.id??=++room.arrowId;
      const clouds=room.clouds.map(({x,y,start})=>({x,y,age:now-start}));
      const novas=(room.novas??[]).map(({x,y,start})=>({x,y,age:now-start}));
      for(const ws of room.members){
        const marks=ws.trail?.slice(ws.sentMarks||0).map(({x,y,angle,born})=>({x,y,angle,age:now-born}));
        if(ws.bufferedAmount>=65536)continue;
        ws.sentMarks=ws.trail?.length||0;
        send(ws,{type:'state',stage,serverTime:now,marks:marks?.length?marks:undefined,
        roundLimit:room.ffa?rounds:room.roundLimit??arenaRounds,
        dropSeconds:fighting&&!room.ffa?Math.max(0,Math.ceil((room.nextDrop-now)/1000)):undefined,
        ready:room.ready?.has(ws),readyCount:room.ready?.size,
        night,vision:vision(ws.player,now),
        blind:Math.max(0,Math.max(ws.player.blindUntil||0,ws.player.darkUntil||0,ws.player.fearUntil||0)-now),
        blindWait:Math.max(0,Math.ceil(((ws.player.blindReady||0)-now)/1000)),
        players:statePlayers.map(p=>visiblePlayer(ws.player,p,now)),
        round:room.round,bows:room.result?[]:room.bows,clouds,novas,
        arrows:room.arrows,result,copy:copy??null,skeleton,piles,prep,impacts:room.impacts,pickups:room.pickups});
      }
      room.pickups=undefined;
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
