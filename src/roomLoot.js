import {arena} from './arena.js';
import {createBoneCurrency} from './boneCurrency.js';
import {createFear,nearbyLoss} from './fear.js';
import {stepLunge,rollTemperament,endDuel} from './mobility.js';

export function initLoot(room){
  room.loot=createBoneCurrency();
  room.mobs=[];
  room.serial=0;
}

export function heal(p){
  if(p.hp>0&&p.hp<p.maxHp&&p.bones>=3&&!p.healed){
    p.healed=true;
    p.bones-=3;
    p.hp=Math.min(p.maxHp,p.hp+20);
  }
}

export function dropBone(room,p,angle,now){
  if(!p.hp||!p.bones||!Number.isFinite(angle)||now<p.dropReady||room.loot.piles.length>=100)return;
  const point={x:p.x+105*Math.cos(angle),y:p.y+105*Math.sin(angle),radius:30};
  arena.confine(point);
  p.bones--;
  p.dropReady=now+200;
  room.loot.addDrop(point.x,point.y).ready=now+800;
}

export function collect(room,players,now){
  const piles=room.loot.piles;
  for(let i=piles.length-1;i>=0;i--){
    const pile=piles[i];
    if(now<pile.ready)continue;
    let best=64,owner;
    for(const p of players){
      const d=Math.hypot(p.x-pile.x,p.y-pile.y);
      if(p.hp&&d<best){best=d;owner=p}
    }
    if(owner){
      owner.bones+=pile.amount;
      piles.splice(i,1);
    }
  }
}

export function spawnMob(room,p){
  const angle=Math.atan2(-p.y,-p.x)+Math.random()-.5;
  const u={id:--room.serial,name:'Скелет',mob:true,x:p.x+440*Math.cos(angle),y:p.y+440*Math.sin(angle),
    radius:31,hp:12,maxHp:12,facing:1,phase:Math.random()*6,attackTimer:0,
    type:{weapon:'blade',speed:85,reach:10,attackInterval:1.2},
    temperament:rollTemperament(),fearMeter:createFear()};
  arena.confine(u);
  room.mobs.push(u);
  return u;
}

export function killMob(room,u,attacker){
  nearbyLoss(u,room.mobs);
  endDuel(u);
  attacker.progress?.kill();
  if(room.loot.piles.length<100)room.loot.addDrop(u.x,u.y,1+Math.floor(Math.random()*3));
  else room.loot.piles[0].amount++;
}

export function stepMobs(room,players,dt,now,hurt){
  room.mobs=room.mobs.filter(u=>u.hp);
  if(!room.skeletons)return;
  if(room.mobs.length<players.length*2&&now>=(room.nextSpawn||0)){
    spawnMob(room,players[Math.abs(room.serial)%players.length]);
    room.nextSpawn=now+6500;
  }
  for(const u of room.mobs){
    const distance=p=>Math.hypot(p.x-u.x,p.y-u.y);
    const t=players.reduce((a,b)=>distance(a)<distance(b)?a:b);
    const d=distance(t),a=Math.atan2(t.y-u.y,t.x-u.x);
    u.attackTimer=Math.max(0,u.attackTimer-dt);
    u.fearMeter.tick(dt);
    u.fear=u.fearMeter.scared;
    if(u.assaultTarget!==t)endDuel(u);
    if(!stepLunge(u,t,dt,Math.random,room.mobs)){
      const speed=u.fear?-145:u.type.speed;
      u.x+=Math.cos(a)*speed*dt;u.y+=Math.sin(a)*speed*dt;
      u.facing=Math.sign(Math.cos(a)*speed);
    }
    arena.confine(u);
    if(u.lungeHit||(!u.fear&&!u.lunge&&d<=74&&!u.attackTimer)){
      u.lungeHit=null;
      u.attackTimer=u.type.attackInterval;
      hurt(room,t,10,u,now);
      if(room.result)return;
    }
  }
}
