import {hasTalent,talentEffect} from './darkTalents.js';
import {advance} from './networkMovement.js';

export function activate(p,id,now){
  if(!p.arenaMode||!p.hp||!['night','sentinels'].includes(id))return;
  const effect=talentEffect(p,id);
  if(!effect||p[id+'Ready']>now)return;
  p[id+'Ready']=now+effect.cooldown;
  p[id+'Until']=now+effect.duration;
  if(id==='sentinels')p.orbit=[0,1,2];
}

export function monsters(p,now){
  if(!p.hp||!(p.sentinelsUntil>now))return [];
  return p.orbit.map(slot=>{
    const a=(now-p.sentinelsUntil)*.0026+slot*Math.PI*2/3;
    return {slot,x:p.x+86*Math.cos(a),y:p.y+86*Math.sin(a)};
  });
}

// First intersection with a moving guard's current hit circle along this tick's segment.
export function interception(a,dx,dy,targets,now){
  const length=dx*dx+dy*dy;
  if(!length||a.dark)return;
  let best;
  for(const p of targets){
    if(p.id===a.owner||!(p.sentinelsUntil>now))continue;
    for(const g of monsters(p,now)){
      const x=g.x-a.x,y=g.y-a.y,d=x*dx+y*dy;
      const disc=d*d-length*(x*x+y*y-24*24);
      if(disc<0)continue;
      const t=Math.max(0,(d-Math.sqrt(disc))/length);
      if(d+Math.sqrt(disc)>=0&&t<=1&&(!best||t<best.t))best={p,slot:g.slot,t};
    }
  }
  return best;
}

export function pulse(p,targets,now){
  if(!p.arenaMode||!hasTalent(p,'pulse'))return;
  p.wave={x:p.x,y:p.y,start:now};
  for(const q of targets)if(q!==p&&q.hp&&Math.hypot(q.x-p.x,q.y-p.y)<=1500)q.slowUntil=now+2000;
}

export function onStrike(p,q,now){
  if(!p.arenaMode)return;
  if(hasTalent(p,'fear')){
    q.fearUntil=now+1000;
    q.fleeAngle=Math.atan2(q.y-p.y,q.x-p.x);
  }
  if(hasTalent(p,'prey')){
    const marks=q.preyMarks??={};
    if(marks[p.id]>now){
      delete marks[p.id];
      q.darkUntil=now+5000;
    }else marks[p.id]=now+5000;
  }
}

export function flee(p,now,dt){
  if(!p?.hp||!(p.fearUntil>now))return false;
  const {x,y}=p;
  advance(p,Math.cos(p.fleeAngle),Math.sin(p.fleeAngle),dt*1000);
  p.vx=(p.x-x)/dt;p.vy=(p.y-y)/dt;
  return true;
}

export function vision(p,now){
  if(p.fearUntil>now)return 200;
  if(p.darkUntil>now)return 300;
  if(p.blindUntil>now)return 400;
  return Infinity;
}

export function magicState(p,now){
  const left=t=>Math.max(0,(t||0)-now);
  return {night:left(p.nightUntil),slowed:left(p.slowUntil),afraid:left(p.fearUntil),
    marked:Object.values(p.preyMarks||{}).some(t=>t>now),monsters:monsters(p,now),
    wave:p.wave&&now-p.wave.start<600?{x:p.wave.x,y:p.wave.y,age:now-p.wave.start}:undefined};
}
