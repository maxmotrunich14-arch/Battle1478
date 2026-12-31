import {arena} from './arena.js';
import {clearRange} from './cover.js';
import {finishRound} from './ffa.js';
import {scoreMatch} from './arenaRounds.js';
import {playerHitbox} from './units/hitbox.js';
import {items} from './weapons/catalog.js';
import {createProjectileRuntime} from './weapons/projectileRuntime.js';

export const minimumDraw=items.bow.attack.projectile.minCharge;
export const bowRange=charge=>items.bow.reach*Math.max(minimumDraw,Math.min(1,charge));
export const drawMs=()=>items.bow.duration*1000;
export function drawCharge(p,start,now){
  if(start==null)return 0;
  return Math.max(0,Math.min(1,(now-start)/drawMs()));
}
export const spawnRadius=600;
const spawns=[[-spawnRadius,0,0],[spawnRadius,0,Math.PI],[0,-spawnRadius,Math.PI/2],[0,spawnRadius,-Math.PI/2]];

export function spawn(id,name){
  const [x,y,aim]=spawns[id];
  return {id,name,x,y,aim,bones:0,blood:0,dealt:0,radius:30,facing:x>0?-1:1,hp:20,maxHp:20,
    speed:186,dodgeBonus:0,
    ack:0,dodge:null,dodgeCooldown:0};
}

export function fire(room,p,angle,now,random=Math.random){
  if(room.result||p.dodge||!p.hp||!Number.isFinite(angle)||now<p.nextShot||p.drawStarted==null)return false;
  const charge=drawCharge(p,p.drawStarted,now);
  p.drawStarted=null;
  if(charge<minimumDraw)return false;
  p.aim=angle;
  const bow=items.bow;
  const runtime=createProjectileRuntime(p,random);
  runtime.charge(charge*bow.duration,bow,angle,true);
  runtime.charge(0,bow,angle,false);
  const {damage,speed,angle:rolled}=runtime.takeProjectile();
  const direction=rolled;
  const left=clearRange(p,direction,bowRange(charge));
  p.nextShot=now+(runtime.sad?2000:0);
  room.arrows.push({owner:p.id,x:p.x,y:p.y,angle:direction,charge,damage,speed,left,pierce:1,hit:[]});
  return true;
}

export function beginDraw(p,angle,now){
  if(!p.hp||p.dodge||now<p.nextShot||p.drawStarted!=null||!Number.isFinite(angle))return false;
  p.aim=angle;
  p.drawStarted=now;
  return true;
}

export function spawnCopy(x,y){
  return {...spawn(1,'Копия'),id:-1,copy:true,x:x+260,y,reviveAt:0};
}

export function reviveCopy(p,now){
  if(!p.hp&&now>=p.reviveAt){
    p.hp=p.maxHp;
    p.hurtFlash=0;
    p.reviveAt=0;
  }
}

export function damage(room,p,amount,attacker,now,impact){
  if(room.result||p.hp<=0||p.dodge||!Number.isFinite(amount)||amount<=0)return false;
  const before=p.hp;
  p.hp=Math.max(0,p.hp-Math.max(1,Math.round(amount)));
  p.hurtFlash=.24;
  const lost=before-p.hp;
  if(!p.skeleton&&attacker&&attacker!==p&&!attacker.copy&&!attacker.skeleton){
    attacker.blood=(attacker.blood??0)+lost;
  }
  room.impactId=(room.impactId??0)+1;
  (room.impacts??=[]).push({
    x:impact?.x??p.x,y:impact?.y??p.y,
    angle:impact?.angle??Math.atan2(p.y-attacker.y,p.x-attacker.x),
    footX:p.x,footY:p.y+28,seed:room.impactId,targetId:p.id,
    bone:p.skeleton,damage:lost,lethal:p.hp===0
  });
  if(p.skeleton){
    if(!p.hp)room.loot.piles.push({x:p.x,y:p.y+20,amount:1,remains:true,born:now,ready:now+650});
    return p.hp>0;
  }
  if(p.copy){
    if(!p.hp){
      p.reviveAt=now+2200;
      if(room.dev)room.kills++;
      if(room.loot.piles.length<100)room.loot.addDrop(p.x,p.y+30,1);
    }
    return p.hp>0;
  }
  if(room.ffa){
    if(attacker!==p)attacker.dealt+=before-p.hp;
    if(!p.hp){
      p.drawStarted=null;
      finishRound(room,now);
    }
    return p.hp>0;
  }
  if(!p.hp){
    room.result={winner:attacker.id,loser:p.id,text:`${attacker.name} побеждает!`,until:now+4000};
    attacker.wins=(attacker.wins||0)+1;
    scoreMatch(room);
    room.arrows=[];
  }
  return p.hp>0;
}

// Intersect the arrow tip's entire path with each box, nearest hit first.
function contact(a,dx,dy,p){
  let near=0,far=1;
  for(const [start,delta,half] of [
    [a.x-p.x,dx,playerHitbox.halfWidth],
    [a.y-p.y-playerHitbox.offsetY,dy,playerHitbox.halfHeight]
  ]){
    if(!delta){
      if(Math.abs(start)>half)return Infinity;
      continue;
    }
    const t1=(-half-start)/delta,t2=(half-start)/delta;
    near=Math.max(near,Math.min(t1,t2));
    far=Math.min(far,Math.max(t1,t2));
    if(near>far)return Infinity;
  }
  return near;
}

export function stepArrows(room,players,dt,now){
  if(room.result)return;
  const flying=[];
  for(const a of room.arrows){
    const owner=players.find(p=>p.id===a.owner);
    if(!owner)continue;
    const distance=Math.min(a.left,a.speed*dt);
    const dx=Math.cos(a.angle)*distance,dy=Math.sin(a.angle)*distance;
    const hits=players.filter(p=>p.id!==a.owner&&!a.hit.includes(p.id)&&!p.dodge&&p.hp>0)
      .map(p=>({p,t:contact(a,dx,dy,p)})).filter(hit=>hit.t<Infinity).sort((u,v)=>u.t-v.t);
    for(const hit of hits){
      const target=hit.p;
      a.hit.push(target.id);
      damage(room,target,a.damage,owner,now,{x:a.x+dx*hit.t,y:a.y+dy*hit.t,angle:a.angle});
      if(room.result)return;
      if(--a.pierce<=0)break;
    }
    a.x+=dx;a.y+=dy;
    a.left-=distance;
    if(a.pierce<=0||a.left<=0)continue;
    if(Math.hypot(a.x,a.y)<=arena.radius)flying.push(a);
  }
  room.arrows=flying;
}
