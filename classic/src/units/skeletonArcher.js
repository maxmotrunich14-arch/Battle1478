import {createShooter} from '../shooter.js';
import {weapons} from './catalog.js';
import {createFear} from '../fear.js';
import {arena,wallDistance} from '../arena.js';
import {escapeSpeed,lineRange} from './archerLine.js';
import {sideStep,fleeStep} from './footwork.js';

export const archerChance=round=>round<3 ? 0 : round===3 ? .2 : .3;

export function equipArcher(u,random=Math.random){
  const bow=weapons.bow;
  u.type={...u.type,weapon:'bow',weaponTags:bow.tags,reach:bow.reach,attackInterval:bow.attackInterval*3,fearBase:10,
    hp:u.type.hp/2,damage:bow.damage,maxDamage:bow.maxDamage,arrowSpeed:bow.arrowSpeed};
  u.shotRandom=random;
  u.fearMeter=createFear(10,()=>.5);
  u.shooter=createShooter(random,{duration:u.type.attackInterval,damage:[bow.damage,bow.maxDamage],
    misfireChance:bow.misfire/100});
}

export function senseHero(u,hero){
  const distance=Math.hypot(hero.x-u.x,hero.y-u.y);
  if(distance>270)u.heroNear=false;
  if(distance<190&&!u.heroNear){
    u.heroNear=true;
    u.fearMeter.add(5);
  }
}

export function aimArcher(u,dt,companions=[],random=Math.random,others=[]){
  if(dt<=0)return;
  const x=u.x,y=u.y;
  planArcher(u,dt,companions,random,others);
  const motion=u.motion??={x:0,y:0};
  const blend=1-Math.exp(-dt*12);
  motion.x+=((u.x-x)/dt-motion.x)*blend;
  motion.y+=((u.y-y)/dt-motion.y)*blend;
  u.x=x+motion.x*dt;u.y=y+motion.y*dt;
  const r=Math.hypot(u.x,u.y),limit=arena.radius-(u.radius??38);
  if(r>limit){
    const nx=u.x/r,ny=u.y/r;
    const outward=Math.max(0,motion.x*nx+motion.y*ny);
    motion.x-=outward*nx;motion.y-=outward*ny;
    u.x=nx*limit;u.y=ny*limit;
  }
  const target=u.assaultTarget;
  if(u.tactic==='fight'){
    u.aim=Math.atan2(target.y-u.y,target.x-u.x);
    u.holding=Math.hypot(motion.x,motion.y)<1;
  }else u.stride=null;
}

function planArcher(u,dt,companions,random,others){
  const target=u.assaultTarget,dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy);
  if(u.line){
    const slot=u.lineSlot,x=slot.x-u.x,y=slot.y-u.y,gap=Math.hypot(x,y);
    const move=Math.min(1,slot.speed*dt/(gap||1));
    u.x+=x*move;u.y+=y*move;
    u.holding=gap<1;u.backing=false;
    u.aim=Math.atan2(target.y-u.y,target.x-u.x);
    if(Math.abs(dx)>1)u.facing=Math.sign(dx);
    u.tactic=d<=lineRange*u.type.reach?'fight':'chase';
    return;
  }
  const multiplier=escapeSpeed(u.escapeLeft);
  if(u.escapeLeft>12){
    u.tactic='evade';
    fleeStep(u,target,dt,u.type.retreatSpeed*u.pace*multiplier,arena.radius-u.radius,u.scatterAngle);
    return;
  }
  let threat=target,range=d;
  for(const ally of companions){
    const gap=Math.hypot(ally.x-u.x,ally.y-u.y);
    if(gap<range){range=gap;threat=ally}
  }
  u.backing=range<(u.backing?280:190);
  if(u.backing){
    u.tactic='evade';u.holding=false;
    let x=(u.x-threat.x)/(range||1),y=(u.y-threat.y)/(range||1);
    if(!range)x=1;
    const radius=Math.hypot(u.x,u.y);
    if(radius>arena.radius-u.radius-50&&u.x*x+u.y*y>0){
      const side=u.x*y-u.y*x>=0?1:-1;
      x=-side*u.y/radius;y=side*u.x/radius;
    }
    const step=u.type.retreatSpeed*u.pace*dt*multiplier;
    u.x+=x*step;u.y+=y*step;
    if(Math.abs(x)>.05)u.facing=Math.sign(x);
    return;
  }
  u.aim=Math.atan2(dy,dx);
  if(Math.abs(dx)>1)u.facing=Math.sign(dx);
  u.holding=d<=u.type.reach+.1;
  u.tactic=u.holding?'fight':'chase';
  if(!u.holding){
    const step=Math.min(d-u.type.reach,u.type.speed*u.pace*dt*multiplier)/d;
    u.x+=dx*step;u.y+=dy*step;
  }else if(d>280){
    // Walk a short arc so strafing never pushes a shooter beyond bow range.
    const angle=sideStep(u,dx/d,dy/d,dt,others,random)*32*multiplier/d;
    const x=target.x-dx*Math.cos(angle)+dy*Math.sin(angle);
    const y=target.y-dx*Math.sin(angle)-dy*Math.cos(angle);
    u.x=x;u.y=y;
  }
}

export function shootArrow(u,dt,arrows){
  u.releaseTime=Math.max(0,(u.releaseTime||0)-dt);
  if(u.tactic!=='fight'||!u.assaultTarget?.hp)return;
  if(u.line){
    const line=u.line;
    if(!line.volley||u.lastVolley===line.volley)return;
    u.lastVolley=line.volley;
    const angle=u.aim+(u.shotRandom()*2-1)*Math.PI/180*15;
    u.releaseTime=.18;u.releaseAngle=angle;
    arrows.push({angle,damage:u.type.damage+Math.floor(u.shotRandom()*(u.type.maxDamage-u.type.damage+1)),
      x:u.x,y:u.y,speed:u.type.arrowSpeed,left:(u.type.reach+45)*lineRange});
    return;
  }
  const shot=u.shooter.update(dt,u.aim);
  if(shot){
    // Slight individual variation; line volleys use a wider shared-formation spread.
    shot.angle+=(u.shotRandom()*2-1)*Math.PI/180*3;
    u.releaseTime=.18;
    u.releaseAngle=shot.angle;
    arrows.push({...shot,x:u.x,y:u.y,speed:u.type.arrowSpeed,left:u.type.reach+45});
  }
}

export function archerPose(u){
  const aiming=u.tactic==='fight'&&(!!u.line||!u.shooter.sad);
  const release=(u.releaseTime||0)/.18;
  const p=u.line?Math.max(0,Math.min(1,u.lineCharge??0)):aiming?u.shooter.progress:0;
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const pull=smooth((p-.2)/.62);
  const angle=release?u.releaseAngle:aiming?u.aim:u.facing<0?Math.PI-.6:.6;
  const grip=30,tip=16;
  const nock=tip-26*pull+release*6*Math.sin(15*(1-release));
  return {angle,grip,tip,nock,pull,release,loaded:aiming&&p>.13&&!release};
}

export function flyArrows(arrows,dt,targets,incoming){
  for(let i=arrows.length-1;i>=0;i--){
    const a=arrows[i];
    const dx=Math.cos(a.angle),dy=Math.sin(a.angle);
    a.left=Math.min(a.left,wallDistance(a,dx,dy,2));
    const step=Math.min(a.left,a.speed*dt);
    let victim,first=Infinity;
    for(const t of targets){
      if(!t.hp)continue;
      const x=t.x-a.x,y=t.y-a.y,along=x*dx+y*dy;
      const square=((t.radius||30)+2)**2-(x*dy-y*dx)**2;
      if(square<0)continue;
      const half=Math.sqrt(square),hit=Math.max(0,along-half);
      if(along+half>=0&&hit<=step&&hit<first){victim=t;first=hit}
    }
    if(victim)incoming.set(victim,(incoming.get(victim)||0)+a.damage);
    a.x+=dx*step;a.y+=dy*step;a.left-=step;
    if(victim||a.left<=0)arrows.splice(i,1);
  }
}
