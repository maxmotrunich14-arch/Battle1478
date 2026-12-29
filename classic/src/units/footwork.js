import {rectangleOverlap} from './hitbox.js';
import {arena} from '../arena.js';

// Check both sides before starting a short step. Recheck if another body moves in.
export function sideStep(u,nx,ny,dt,others,random=Math.random){
  const stride=u.stride??={time:0,rest:0,side:0};
  const clear=side=>{
    const pos={x:u.x-ny*side*22,y:u.y+nx*side*22};
    // A tangential step follows an arc; reject only the outward component.
    const radius=Math.hypot(u.x,u.y);
    const outward=(nx*u.y-ny*u.x)*side/(radius||1);
    if(outward>0&&radius+outward*22>arena.radius-(u.radius??38))return false;
    return !others.some(v=>v!==u&&v.hp&&rectangleOverlap(pos,v)&&
      ((v.y-u.y)*nx-(v.x-u.x)*ny)*side>=0);
  };
  if(stride.rest>0){stride.rest-=dt;u.holding=true;return 0}
  if(stride.time<=0){
    const side=random()<.5?-1:1;
    stride.side=clear(side)?side:clear(-side)?-side:0;
    stride.time=.52;
  }
  if(!stride.side||!clear(stride.side)){
    stride.time=0;stride.rest=.14;u.holding=true;return 0;
  }
  // Integrate a sin² velocity curve so both ends of each step are at rest.
  const distance=t=>t/2-.52*Math.sin(2*Math.PI*t/.52)/(4*Math.PI);
  const remaining=Math.max(0,stride.time-dt);
  const step=distance(stride.time)-distance(remaining);
  stride.time=remaining;
  if(stride.time<=0)stride.rest=.14+random()*.24;
  u.holding=false;
  return stride.side*step;
}

export function fleeStep(u,threat,dt,speed,edge,spread=0){
  const angle=Math.atan2(u.y-threat.y,u.x-threat.x)+spread;
  let dx=Math.cos(angle),dy=Math.sin(angle);
  const r=Math.hypot(u.x,u.y);
  if(r>=edge-2&&u.x*dx+u.y*dy>0){
    const side=u.x*dy-u.y*dx>=0?1:-1;
    dx=-side*u.y/r;dy=side*u.x/r;
  }
  u.x+=dx*speed*dt;u.y+=dy*speed*dt;
  if(Math.abs(dx)>.05)u.facing=Math.sign(dx);
  u.holding=false;
}

export function watchTraffic(u,dt,random=Math.random){
  if(u.pause>0||u.holding||u.state==='waiting'){u.progress=null;return}
  const p=u.progress??={x:u.x,y:u.y,time:0};
  p.time+=dt;
  if(p.time<.2-1e-8)return;
  if(Math.hypot(u.x-p.x,u.y-p.y)<3&&random()<.3){
    u.pause=.45+random()*.55;
    u.holding=true;
  }
  u.progress=null;
}
