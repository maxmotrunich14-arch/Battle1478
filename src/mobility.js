export const dodgeRules={id:'dash',distance:125,duration:.16,cooldown:1.8};
// The equipped dodge type drives its HUD icon. More dodge types can be added
// here and selected through p.dodgeId without changing the cooldown widget.
export const dodgeTypes={
  dash:{id:'dash',icon:'dash',name:'Рывок',color:'#7df7df',glow:'#45ffd9'}
};
export const getDodge=id=>dodgeTypes[id]??dodgeTypes.dash;
export const dodgeCharge=(remaining,bonus=0,cooldown=dodgeRules.cooldown)=>
  1-Math.max(0,Math.min(1,remaining/(cooldown*(1-bonus/100))));

export function startDodge(p,x,y){
  const norm=Math.hypot(x,y);
  if(!p.hp||p.dodgeCooldown>0||norm<.05)return false;
  const dodge=getDodge(p.dodgeId);
  p.dodge={id:dodge.id,x:x/norm,y:y/norm,left:dodgeRules.duration};
  p.dodgeCooldown=dodgeRules.cooldown*(1-(p.dodgeBonus||0)/100);
  const ambush=p.skills?.get('ambush');
  if(ambush)ambush.wait=0;
  if(p.traits?.reload)p.shadowWait=Math.max(0,p.shadowWait-p.traits.reload);
  return true;
}

export function stepDodge(p,dt){
  p.dodgeCooldown=Math.max(0,(p.dodgeCooldown??0)-dt);
  const dash=p.dodge;
  if(!dash)return false;
  const step=Math.min(dt,dash.left)*dodgeRules.distance/dodgeRules.duration;
  p.x+=dash.x*step;p.y+=dash.y*step;
  p.vx=p.vy=0;
  if(Math.abs(dash.x)>.05)p.facing=Math.sign(dash.x);
  dash.left-=dt;
  if(dash.left<=0)p.dodge=null;
  return true;
}

import {bodyShape} from './units/hitbox.js';

export const lungeRules={chance:.2,charge:.44,speed:300,range:300,cooldown:1,spacing:40,tolerance:5};
const temperaments=[
  {name:'Осторожный',chance:.15},
  {name:'Уравновешенный',chance:lungeRules.chance},
  {name:'Дерзкий',chance:.25}
];
export const rollTemperament=(random=Math.random)=>temperaments[Math.floor(random()*3)];

export function endDuel(u){
  u.duel=null;
  u.lunge=null;
  u.lungeHit=null;
}

// A duel owns movement and attacks until the opponent leaves its outer radius.
export function stepLunge(u,target,dt,random=Math.random,others=[]){
  if(u.pack||u.column||u.rally||u.fear||!target?.hp||u.type.weapon==='bow'){
    endDuel(u);return false;
  }
  const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy);
  const range=u.type.fightRange??lungeRules.range;
  if(!u.lunge&&d>range+(u.duel?70:0)){
    endDuel(u);return false;
  }
  const nature=u.temperament??temperaments[1];
  const duel=u.duel??={side:Math.sin(u.phase||0)<0?-1:1,turn:1.3,wait:1,back:0,elapsed:0};
  const nx=d?dx/d:1,ny=d?dy/d:0;
  const blocked=(x,y,length)=>others.some(v=>{
    if(v===u||!v.hp)return false;
    const vx=v.x-u.x,vy=v.y-u.y,along=vx*x+vy*y;
    if(along<=0||along>=length)return false;
    const shape=bodyShape(v);
    const width=Math.abs(y)*shape.halfWidth+Math.abs(x)*shape.halfHeight;
    return Math.abs(vx*y-vy*x)<width+u.radius;
  });
  u.assaultTarget=target;
  u.tactic='duel';
  if(Math.abs(nx)>.05)u.facing=Math.sign(nx);
  if(!u.lunge){
    duel.elapsed+=dt;
    const reach=u.radius+(target.radius||30)+3+u.type.reach;
    const orbit=reach+lungeRules.spacing;
    const speed=(u.type.speed??80)*(u.pace??1);
    if(duel.back<=0&&d<=reach+(duel.closing?64:38)){
      duel.closing=true;
      duel.wait=1;
      u.tactic='fight';
      const step=Math.min(Math.max(0,d-reach+3),speed*dt);
      u.x+=nx*step;u.y+=ny*step;
      return true;
    }
    duel.closing=false;
    duel.wait=Math.max(0,duel.wait-dt);
    if(duel.wait<=1e-8&&duel.back<=0&&Math.abs(d-orbit)<=lungeRules.tolerance&&!blocked(nx,ny,d)){
      duel.wait=lungeRules.cooldown;
      const chance=Math.min(.85,nature.chance+.05*Math.floor((duel.elapsed+1e-8)/2));
      if(random()<chance){
        duel.elapsed=0;
        u.lunge={target,x:nx,y:ny,left:d,charge:lungeRules.charge};
      }
    }
    if(!u.lunge){
      duel.turn-=dt;
      if(duel.turn<=0){duel.side*=-1;duel.turn=1.4+.45*Math.sin(u.phase||0)}
      const radial=duel.back>0?-speed*1.1:Math.max(-speed,Math.min(speed,(d-orbit)*3));
      const lateral=duel.side*speed*(duel.back>0?.18:.58);
      const blend=1-Math.exp(-dt*9);
      duel.vx??=0;duel.vy??=0;
      duel.vx+=(nx*radial-ny*lateral-duel.vx)*blend;
      duel.vy+=(ny*radial+nx*lateral-duel.vy)*blend;
      duel.back=Math.max(0,duel.back-dt);
      u.x+=duel.vx*dt;
      u.y+=duel.vy*dt;
      return true;
    }
  }
  const dash=u.lunge;
  if(!dash.target.hp||blocked(dash.x,dash.y,dash.left)){
    u.lunge=null;u.holding=false;
    duel.wait=lungeRules.cooldown;
    return true;
  }
  u.tactic='lunge';
  u.holding=dash.charge>0;
  if(Math.abs(dash.x)>.05)u.facing=Math.sign(dash.x);
  if(dash.charge>0){
    const back=8*Math.min(dt,dash.charge)/lungeRules.charge;
    u.x-=dash.x*back;u.y-=dash.y*back;
    dash.left+=back;
    dash.charge=Math.max(0,dash.charge-dt);
    return true;
  }
  // Sweep along the locked line, even if another ally becomes closer.
  const victim=dash.target;
  const reach=u.radius+(victim.radius||30)+3;
  const x=victim.x-u.x,y=victim.y-u.y;
  const side=x*dash.y-y*dash.x;
  const contact=Math.abs(side)<=reach?x*dash.x+y*dash.y-Math.sqrt(reach*reach-side*side):Infinity;
  const step=Math.min(dash.left,lungeRules.speed*dt);
  const hit=victim.hp>0&&contact<=step&&(contact>=0||Math.hypot(x,y)<=reach);
  const travel=hit?Math.max(0,contact):step;
  u.x+=dash.x*travel;u.y+=dash.y*travel;
  dash.left-=travel;
  if(hit||dash.left<=0){
    u.lunge=null;
    u.lungeHit=hit?victim:null;
    if(hit)u.attackTimer=u.type.attackInterval;
    duel.wait=lungeRules.cooldown;
    const retreatSpeed=(u.type.speed??80)*(u.pace??1)*1.1;
    duel.back=hit ? (u.type.reach+lungeRules.spacing)/retreatSpeed+.12 : .64;
    duel.vx=duel.vy=0;
    duel.side*=-1;
    u.tactic='duel';
  }
  return true;
}
