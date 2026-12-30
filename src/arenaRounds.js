import {vision} from './arenaMagic.js';
export const offers=[
  {id:'quiver',name:'Лёгкая тетива',text:'На 10% меньше времени на натяжение'},
  {id:'boots',name:'Сапоги гонца',text:'+8% к скорости бега'},
  {id:'guard',name:'Костяная броня',text:'−2 урона от первого удара, минимум 1'}
];

export function prepare(room){
  room.start=Infinity;
  room.ready=new Set();
  for(const {player:p} of room.members){
    p.arenaMode=true;
    p.speed=186;
    p.guardCharge=false;
    p.purchase=null;
    p.blindUntil=p.blindReady=0;
    p.blindArmed=false;
    p.nightUntil=p.nightReady=p.sentinelsUntil=p.sentinelsReady=p.darkUntil=p.fearUntil=p.slowUntil=0;
    p.preyMarks={};p.orbit=[];p.wave=null;
  }
}

export function phase(room,now){
  if(room.ffa||!room.round||room.result)return;
  if(room.start===Infinity)return 'ready';
  if(now<room.countAt)return 'shop';
  if(now<room.start)return 'count';
}

export function checkReady(room,now){
  if(phase(room,now)!=='ready'||room.ready.size!==room.members.size)return;
  room.closed=true;
  scheduleFight(room,now+(room.shopMs??10000));
  return true;
}

function scheduleFight(room,countAt){
  room.countAt=countAt;
  room.start=room.countAt+(room.countMs??3000);
  room.nextDrop=room.start+900;
}

export function skipShop(room,now){
  if(room.solo&&phase(room,now)==='shop')scheduleFight(room,now);
}

export function buy(room,p,id,now){
  if(phase(room,now)!=='shop'||p.purchase||!offers.some(o=>o.id===id))return false;
  p.purchase=id;
  if(id==='boots')p.speed=186*1.08;
  if(id==='guard')p.guardCharge=true;
  return true;
}

export function visiblePlayer(viewer,p,now){
  const outside=Math.hypot(p.x-viewer.x,p.y-viewer.y)>vision(viewer,now);
  if(p.id!==viewer.id&&(p.invisible||outside))
    return {id:p.id,name:p.name,hp:p.hp,concealed:true};
  return p;
}

// Marks belong to a connection, never to the public player snapshot.
export function track(ws,now){
  const p=ws.player;
  if(!p.arenaMode)return;
  p.speed=186*(p.purchase==='boots'?1.08:1)*(p.nightUntil>now?1.1:1);
  if(!p.talents.includes('trail'))return;
  const points=ws.trail??=[];
  let near=false,lit=false;
  for(const q of points){
    const d=(q.x-p.x)**2+(q.y-p.y)**2;
    if(d<30**2)near=true;
    if(d<=32**2&&now-q.born>=5000)lit=true;
  }
  if(!near)points.push({x:p.x,y:p.y,angle:Math.atan2(p.vy,p.vx),born:now});
  if(lit)p.speed*=1.3;
}
