import {randomBytes} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {advance} from './src/networkMovement.js';
import {initLoot,dropBone,collect,stepMobs,heal} from './src/roomLoot.js';
import {beginDraw,fire,spawn,stepArrows,damage,drawCharge} from './src/duel.js';
import {createShooter} from './src/shooter.js';
import {weapons} from './src/units/catalog.js';
import {dodgeRules} from './src/mobility.js';
import book from './src/progression/tree.json' with {type:'json'};
import {createProgress,effects,validateBook} from './src/progression/model.js';
import {paths} from './src/progression/schools.js';
import {skillDescription,skills as automaticSkills,updateSkills} from './src/progression/skills.js';
const talentBook=validateBook(book);

const capacity=4,step=1/30;
function resetRound(room,now){
  room.round++;
  room.mobs=[];
  room.nextSpawn=now+1500;
  room.arrows=[];
  room.result=null;
  for(const ws of room.members){
    const p=ws.player;
    p.healed=false;
    const {x,y,aim}=spawn(p.id,p.name);
    for(const skill of p.skills.values())skill.wait=0;
    ws.archers=[];
    Object.assign(p,{x,y,aim,radius:30,facing:x>0?-1:1,hp:p.maxHp,ack:0,dodge:null,
      dodgeCooldown:0,nextShot:0,drawStarted:null,hurtFlash:0,burning:new Map(),spirits:[],guards:[],
      still:0,shieldTime:0,skillFlashes:[],summonTime:0,shadowWait:0,archerWait:0});
    ws.credit=100;
    ws.lastMove=now;
    ws.rollReady=0;
    ws.dodgeUntil=0;
  }
}
function talentCatalog(ws){
  const run=ws.progress,branches=[];
  for(const [id,path] of paths){
    const unlocked=run.unlocked(id),nodes=[];
    if(unlocked&&run.visit(id))for(const node of run.tree.nodes){
      if(node.id==='root')continue;
      const effect=effects[node.effect];
      const description=automaticSkills[node.effect]
        ?skillDescription(node.effect,node.value)
        :effect?.description?.replaceAll('@',String(node.value))||
          `${effect?.name||node.effect}: +${node.value}`;
      nodes.push({id:node.id,name:node.name,
        description,
        value:node.value,cost:node.cost,state:run.status(node),unlocks:node.unlocks||[]});
    }
    branches.push({id,name:path.name,color:path.color||'#d9b577',parent:path.parent||null,
      unlocked,studied:run.studied(id),nodes});
  }
  run.visit('general');
  const p=ws.player;
  return {points:run.points,untilPoint:run.untilPoint,branches,
    stats:{hp:p.hp,maxHp:p.maxHp,speed:p.speed,damage:p.damageBonus,armor:p.armor,
      crit:p.crit,dodge:p.dodgeBonus,haste:p.haste}};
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
    const list=Array.from(rooms.values(),r=>({code:r.code,title:r.title,count:r.members.size,skeletons:r.skeletons}));
    for(const ws of sockets.clients)if(!ws.room)send(ws,{type:'list',list,capacity});
  }
  function leave(ws){
    const room=ws.room;
    if(!room)return;
    room.members.delete(ws);
    room.arrows=room.arrows.filter(a=>a.owner!==ws.player.id);
    if(room.members.size===1)resetRound(room,Date.now());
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
          send(ws,{type:'talents',data:talentCatalog(ws)});
          return;
        }
        if(ws.room.result||m.round!==ws.room.round)return;
        if(m.type==='drop')dropBone(ws.room,ws.player,m.angle,now);
        if(m.type==='heal')heal(ws.player);
        if(m.type==='learn'&&typeof m.branch==='string'&&typeof m.id==='string'){
          if(ws.progress.unlocked(m.branch)&&ws.progress.visit(m.branch)&&ws.progress.learn(m.id)){
            send(ws,{type:'talents',data:talentCatalog(ws),learned:m.id});
          }else send(ws,{type:'talents',data:talentCatalog(ws),error:'Этот талант пока недоступен.'});
          return;
        }
        if(m.type==='draw')beginDraw(ws.player,m.angle,now);
        if(m.type==='cancel-draw')ws.player.drawStarted=null;
        if(m.type==='shoot')fire(ws.room,ws.player,m.angle,now);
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
        room.skeletons=m.skeletons===true;
        rooms.set(code,room);
      }
      if(!room)return error('Комната не найдена');
      if(room.result)return error('Раунд завершён. Войдите через несколько секунд.');
      if(room.members.size>=capacity)return error('Комната заполнена');
      let id=0;
      while([...room.members].some(w=>w.player.id===id))id++;
      ws.player=spawn(id,name);
      ws.player.showHealth=()=>{};
      ws.progress=createProgress(talentBook,ws.player,false);
      ws.player.progress=ws.progress;
      ws.archers=[];
      ws.rollReady=0;
      ws.room=room;
      ws.credit=100;
      ws.lastMove=now;
      room.members.add(ws);
      if(room.members.size<=2)resetRound(room,now);
      send(ws,{type:'joined',code:room.code,title:room.title,id,capacity});
      send(ws,{type:'talents',data:talentCatalog(ws)});
      lobby();
    });
  });
  const tick=setInterval(()=>{
    const now=Date.now();
    for(const room of rooms.values()){
      if(room.result&&now>=room.result.until)resetRound(room,now);
      for(const ws of room.members){
        ws.player.dodgeCooldown=Math.max(0,(ws.rollReady-now)/1000);
        if(ws.player.dodge&&now>=ws.dodgeUntil)ws.player.dodge=null;
        if(now-ws.lastMove>110)ws.player.vx=ws.player.vy=0;
      }
      const players=Array.from(room.members,ws=>ws.player);
      if(!room.result){
        collect(room,players,now);
        stepMobs(room,players,step,now,damage);
      }
      const targetsInRoom=players.concat(room.mobs);
      stepArrows(room,targetsInRoom,step,now);
      for(const p of players){
        p.drawCharge=drawCharge(p,p.drawStarted,now);
        p.recovery=Math.max(0,(p.nextShot||0)-now);
      }
      if(!room.result){
        for(const ws of room.members){
          const p=ws.player,targets=targetsInRoom.filter(other=>other!==p&&other.hp>0);
          for(const target of targets)target.hit=amount=>damage(room,target,amount,p,now);
          updateSkills(p,targets,step);
          if(room.result)break;
          updateArchers(ws,targets,step);
        }
      }
      const result=room.result?{...room.result,seconds:Math.ceil((room.result.until-now)/1000)}:null;
      const statePlayers=players.map(serialisePlayer);
      const mobs=room.mobs.filter(u=>u.hp).map(({x,y,hp,maxHp,facing,holding,attackTimer})=>
        ({x,y,hp,maxHp,facing,holding,attackTimer}));
      const piles=room.loot.piles.map(({x,y,amount})=>({x,y,amount}));
      for(const arrow of room.arrows)arrow.id??=++room.arrowId;
      for(const ws of room.members)send(ws,{type:'state',players:statePlayers,round:room.round,
        arrows:room.arrows,result,mobs,piles});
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
