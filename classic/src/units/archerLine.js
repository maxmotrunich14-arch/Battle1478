import {arena} from '../arena.js';
import {armiesEnabled,linkArmy,center,distance} from './army.js';
export const lineRange=1.4;

export function escapeSpeed(left){
  if(!left)return 1;
  return 1+(Math.abs(10-Math.floor(15-left+1e-8))-5)/10;
}

export function linePlace(i,n){
  if(n===3)return {across:[-57,57,0][i],back:i===2?112:0};
  const count=i<6?Math.min(n,6):n-6;
  return {across:(i%6-(count-1)/2)*108,back:i<6?0:108};
}

function scatter(line){
  line.members.forEach((u,i)=>{
    u.line=null;u.escapeLeft=15;
    u.scatterAngle=(i/(line.members.length-1)-.5)*1.7;
    u.backing=true;
  });
}

function deploy(line,target,dt){
  const {members,army}=line;
  line.bearer=members[2];
  const p=center(members);
  const angle=army?.heading??Math.atan2(target.y-p.y,target.x-p.x);
  const x=Math.cos(angle),y=Math.sin(angle);
  const speed=Math.min(...members.map(u=>u.type.speed))*.6;
  const advance=Math.min(dt*speed,Math.max(0,distance(p,target)-members[0].type.reach*lineRange*.85));
  if(army){
    const front=army.front.line,m=center(front);
    const depth=Math.max(...front.map(u=>(m.x-u.x)*x+(m.y-u.y)*y));
    const gap=depth+205+(members.length>6?54:0);
    p.x=m.x-x*gap;p.y=m.y-y*gap;
  }
  const slots=members.map((u,i)=>linePlace(i,members.length));
  const mean=slots.reduce((s,v)=>s+v.back,0)/slots.length;
  members.forEach((u,i)=>{
    const {across,back}=slots[i],forward=mean-back+(army?0:advance);
    const pos={x:p.x+x*forward-y*across,y:p.y+y*forward+x*across,radius:u.radius};
    arena.confine(pos);
    u.lineSlot={...pos,speed};
  });
}

function volley(line,targets,dt){
  const interval=line.members[0].type.attackInterval/1.2;
  line.volleyWait??=interval;
  line.volley=null;
  const ready=line.members.every(u=>targets.some(t=>t.hp&&distance(u,t)<=lineRange*u.type.reach));
  if(ready){
    line.volleyWait-=dt;
    if(line.volleyWait<=1e-8){
      line.volleyWait+=interval;
      line.volley={};
    }
  }
  line.warning=ready&&line.volleyWait<=.85;
  for(const u of line.members)u.lineCharge=1-line.volleyWait/interval;
}

export function updateLines(fighters,packs,targets,dt){
  const lines=new Set(),free=new Set(),armies=[];
  for(const pack of packs)pack.army=null;
  for(const u of fighters){
    if(u.muster)continue;
    u.fearMeter.army=false;u.army=null;u.standardAt=null;
    if(u.type.weapon!=='bow')continue;
    u.escapeLeft=Math.max(0,(u.escapeLeft||0)-dt);
    if(u.line)lines.add(u.line);
    if(!u.hp||u.fear||u.column||u.pack||u.patrol||u.escapeLeft||u.tactic==='heal'||u.tactic==='retreat'||u.hp<=1||u.hp<u.maxHp*.1){
      u.line=null;continue;
    }
    if(!u.line)free.add(u);
  }
  const join=(line,u)=>{line.members.push(u);u.line=line;free.delete(u)};
  for(const line of lines){
    line.members=line.members.filter(u=>u.hp&&u.line===line);
    if(line.members.length<3){
      for(const u of line.members){u.line=null;free.add(u)}
      lines.delete(line);
    }
  }
  for(const line of lines){
    const p=center(line.members);
    for(const u of free)if(line.members.length<12&&distance(p,u)<=360)join(line,u);
  }
  while(free.size>=3){
    let near=[];
    for(const seed of free){
      const group=[...free].filter(u=>distance(seed,u)<=360);
      if(group.length>near.length)near=group.slice(0,12);
      if(near.length===12)break;
    }
    if(near.length<3)break;
    const line={members:[]};
    for(const u of near)join(line,u);
    lines.add(line);
  }
  for(const line of lines){
    const p=center(line.members);
    const target=targets.reduce((best,t)=>t.hp&&(!best||distance(p,t)<distance(p,best))?t:best,null);
    if(!target){for(const u of line.members)u.line=null;continue}
    if(line.members.some(u=>targets.some(t=>t.hp&&distance(u,t)<150))){
      scatter(line);continue;
    }
    const d=distance(p,target)||1,nx=(target.x-p.x)/d,ny=(target.y-p.y)/d;
    let front=null,best=Infinity;
    if(armiesEnabled)for(const pack of packs){
      if(!pack.line.length||pack.army)continue;
      const m=center(pack.line),dx=m.x-p.x,dy=m.y-p.y;
      if(line.army?.front===pack&&distance(m,p)<1050){front=pack;break}
      const forward=dx*nx+dy*ny;
      if(forward>0&&forward<=Math.min(d,850)&&Math.abs(dx*ny-dy*nx)<=320&&forward<best){
        front=pack;best=forward;
      }
    }
    if(front)armies.push(linkArmy(front,line,Math.atan2(ny,nx),dt));
    else line.army=null;
    deploy(line,target,dt);
    volley(line,targets,dt);
  }
  return armies;
}
