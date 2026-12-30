import {arena} from './arena.js';
import {interception,onStrike} from './arenaMagic.js';
import {clearRange} from './cover.js';
import {finishRound,rounds,rewardRound} from './ffa.js';
import {playerHitbox} from './units/hitbox.js';
import {attackStats} from './progression/model.js';
import {items} from './weapons/catalog.js';
import {createProjectileRuntime} from './weapons/projectileRuntime.js';
import {weaponHit} from './progression/specialties.js';
import {hasTalent,talentEffect,drawFactor,bowDamageBonus,extraPierce,outgoingMultiplier,echoMultiplier,incomingMultiplier,afterHit} from './darkTalents.js';

export const minimumDraw=items.bow.attack.projectile.minCharge;
export const bowRange=charge=>items.bow.reach*Math.max(minimumDraw,Math.min(1,charge));
export const drawMs=p=>attackStats(items.bow,p).duration*1000*drawFactor(p)*(p.purchase==='quiver'?.9:1)/
  (hasTalent(p,'marksman')?1.2:1);
export function drawCharge(p,start,now){
  if(start==null)return 0;
  const overlap=(until,duration)=>until?Math.max(0,Math.min(now,until)-Math.max(start,until-duration)):0;
  const night=overlap(p.nightUntil,10000),slow=overlap(p.slowUntil,2000);
  const both=night&&slow?Math.max(0,Math.min(now,p.nightUntil,p.slowUntil)-Math.max(start,p.nightUntil-10000,p.slowUntil-2000)):0;
  return Math.max(0,Math.min(1,(now-start+night*.1-slow*.4-both*.04)/drawMs(p)));
}
export const spawnRadius=600;
const spawns=[[-spawnRadius,0,0],[spawnRadius,0,Math.PI],[0,-spawnRadius,Math.PI/2],[0,spawnRadius,-Math.PI/2]];

export function spawn(id,name){
  const [x,y,aim]=spawns[id];
  return {id,name,x,y,aim,bones:0,dealt:0,xp:0,level:0,branch:null,talents:[],radius:30,facing:x>0?-1:1,hp:20,maxHp:20,
    speed:186,damageBonus:0,armor:0,crit:0,fury:0,pierce:0,dodgeBonus:0,
    haste:0,ack:0,dodge:null,dodgeCooldown:0,skills:new Map(),traits:{},
    skillFlashes:[],burning:new Map(),spirits:[],guards:[],still:0,shieldTime:0};
}

export function fire(room,p,angle,now,random=Math.random){
  if(room.result||p.dodge||!p.hp||!Number.isFinite(angle)||now<p.nextShot||p.drawStarted==null)return false;
  const charge=drawCharge(p,p.drawStarted,now);
  p.drawStarted=null;
  if(charge<minimumDraw)return false;
  p.aim=angle;
  const bow=attackStats(items.bow,p);
  const runtime=createProjectileRuntime(p,random);
  runtime.charge(charge*bow.duration,bow,angle,true);
  runtime.charge(0,bow,angle,false);
  const {damage,speed,angle:rolled}=runtime.takeProjectile();
  const direction=hasTalent(p,'sight')?angle:rolled;
  const left=clearRange(p,direction,bowRange(charge));
  p.nextShot=now+(runtime.sad?2000:0);
  room.arrows.push({owner:p.id,x:p.x,y:p.y,angle:direction,charge,damage:damage+bowDamageBonus(p),speed,left,
    pierce:1+extraPierce(p),hit:[]});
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

export function damage(room,p,amount,attacker,now,random=Math.random){
  if(room.result||p.hp<=0||p.dodge)return false;
  // «Щит тьмы» полностью поглощает один удар.
  if(p.wardUntil>now){p.wardUntil=0;return true}
  const before=p.hp;
  const guard=p.still>=.6?Math.min(75,p.traits?.guard||0):0;
  let output=amount;
  if(attacker?.arenaMode&&hasTalent(attacker,'marksman')&&random()<.5)output*=2;
  if(attacker&&attacker!==p)output*=outgoingMultiplier(attacker,p,now)*echoMultiplier(attacker);
  output*=incomingMultiplier(p);
  if(p.guardCharge){output-=2;p.guardCharge=false}
  p.hp=Math.max(0,p.hp-Math.max(1,Math.round(output*(1-(p.armor||0)/100)*
    (1-guard/100)*(p.shieldTime>0?.5:1))));
  p.hurtFlash=.24;
  if(p.hp>0&&attacker&&attacker!==p){
    afterHit(attacker,p,now);
    onStrike(attacker,p,now);
  }
  if(p.skeleton){
    if(!p.hp)room.loot.piles.push({x:p.x,y:p.y+20,amount:1,remains:true,born:now,ready:now+650});
    return p.hp>0;
  }
  if(p.copy){
    if(!p.hp){
      p.reviveAt=now+2200;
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
    room.result.final=room.round>=rounds;
    rewardRound(room);
    room.result.scores=Array.from(room.members??[],({player})=>({name:player.name,wins:player.wins||0}));
    attacker.progress?.kill();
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
    const guard=!room.ffa&&interception(a,dx,dy,players,now);
    if(!room.ffa&&!a.dark&&hasTalent(owner,'robin')&&owner.hp&&distance>0){
      const end=Math.min(hits[a.pierce-1]?.t??1,guard?.t??1);
      const piles=room.loot.piles;
      for(let i=piles.length-1;i>=0;i--){
        const q=piles[i];
        if(!q.fountain||q.ready>now)continue;
        const t=Math.max(0,Math.min(end,((q.x-a.x)*dx+(q.y-a.y)*dy)/(distance*distance)));
        if(Math.hypot(a.x+t*dx-q.x,a.y+t*dy-q.y)>28)continue;
        piles.splice(i,1);
        if(!owner.infiniteBones)owner.bones+=q.amount;
        (room.pickups??=[]).push({id:owner.id,x:q.x,y:q.y,amount:q.amount});
      }
    }
    const targets=players.filter(p=>p!==owner&&p.hp&&!p.dodge);
    for(const hit of hits){
      if(guard&&guard.t<=hit.t)break;
      const target=hit.p;
      a.hit.push(target.id);
      target.hit=amount=>damage(room,target,amount,owner,now);
      const hp=target.hp;
      weaponHit(owner,target,a.damage,a.angle,targets,'bow');
      if(target.hp<hp){
        const blind=owner.blindArmed&&!room.ffa&&!a.dark&&talentEffect(owner,'blind');
        if(blind){
          owner.blindArmed=false;
          owner.blindReady=now+blind.cooldown;
          target.blindUntil=now+blind.duration;
        }
        room.impactId=(room.impactId??0)+1;
        (room.impacts??=[]).push({x:a.x+dx*hit.t,y:a.y+dy*hit.t,
          footX:target.x,footY:target.y+28,angle:a.angle,seed:room.impactId,
          targetId:target.id,bone:target.skeleton,damage:hp-target.hp,lethal:target.hp===0});
      }
      if(room.result)return;
      if(--a.pierce<=0)break;
    }
    if(guard&&a.pierce>0){
      guard.p.orbit=guard.p.orbit.filter(slot=>slot!==guard.slot);
      continue;
    }
    a.x+=dx;a.y+=dy;
    a.left-=distance;
    if(a.pierce<=0||a.left<=0)continue;
    if(Math.hypot(a.x,a.y)<=arena.radius)flying.push(a);
  }
  room.arrows=flying;
}
