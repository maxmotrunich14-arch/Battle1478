import {units,skeletonDamage} from '../classic/src/units/catalog.js';
import {rollTemperament,stepLunge,endDuel} from '../classic/src/mobility.js';
import {arena} from './arena.js';
import {clearRange,blockMovement} from './cover.js';
import {spawn,damage} from './duel.js';

export function trainingSkeleton(x,y){
  const type=units.infantry;
  return {...spawn(1,'Скелет'),id:-2,skeleton:true,type,x:x+215,y,
    radius:type.radius,hp:type.hp,maxHp:type.hp,speed:type.speed,pace:1,
    temperament:rollTemperament(),phase:Math.random()*Math.PI*2,
    attackTimer:0,strike:0,holding:true};
}

export function stepSkeleton(room,hero,dt,now,random=Math.random){
  const u=room.skeleton;
  if(!u?.hp||!hero.hp||room.result)return;
  const {x,y,type}=u,dx=hero.x-x,dy=hero.y-y,d=Math.hypot(dx,dy);
  u.strike=Math.max(0,u.strike-dt);
  u.attackTimer=Math.max(0,u.attackTimer-dt);
  u.aim=Math.atan2(dy,dx);
  u.holding=false;
  const blocked=clearRange(u,u.aim,d)<d;
  if(blocked)endDuel(u);
  if(blocked||!stepLunge(u,hero,dt,random)){
    // Follow the obstacle towards its end until the player is in sight.
    if(blocked){
      u.side??=dy>=0?1:-1;
      u.aim+=u.side*Math.PI*.44;
    }else u.side=null;
    u.x+=Math.cos(u.aim)*type.speed*dt;
    u.y+=Math.sin(u.aim)*type.speed*dt;
    u.facing=Math.cos(u.aim)<0?-1:1;
  }
  blockMovement(u,x,y);
  arena.confine(u);
  u.vx=(u.x-x)/dt;u.vy=(u.y-y)/dt;
  const gap=Math.hypot(hero.x-u.x,hero.y-u.y);
  const reach=u.radius+hero.radius+3+type.reach;
  const hit=u.lungeHit===hero;
  u.lungeHit=null;
  if(!blocked&&gap<=reach&&(hit||(!u.lunge&&!u.attackTimer))){
    u.strike=.28;
    u.attackTimer=type.attackInterval;
    damage(room,hero,skeletonDamage(type.damage),u,now);
  }
  u.holding ||= Math.hypot(x-u.x,y-u.y)<.01;
}

// Keep the AI's live target references off the wire.
export function skeletonState(u){
  if(!u?.hp)return;
  const {id,name,x,y,hp,maxHp,speed,facing,aim,phase,holding,strike}=u;
  return {id,name,x,y,hp,maxHp,speed,facing,aim,phase,holding,strike,skeleton:true,
    vx:u.vx||0,vy:u.vy||0,charge:u.lunge?.charge};
}
