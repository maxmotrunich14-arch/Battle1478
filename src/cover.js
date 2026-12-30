import {wallDistance} from './arena.js';
import {masonry,post} from './art/stone.js';

// Overlapping round stones form the same silhouette for arrows and player collision.
export const walls=[];
for(let quadrant=0;quadrant<4;quadrant++){
  for(let i=0;i<=44;i++){
    const t=quadrant*Math.PI/2+.12+i*(Math.PI/2-.24)/44;
    walls.push({x:840*Math.cos(t),y:840*Math.sin(t),end:i===0||i===44,tile:Math.min(i,44-i)%masonry.length});
  }
}
export const altarHalf=26;
const radius=26;
export function blockMovement(p,oldX,oldY){
  const r=p.radius+radius;
  const dx=p.x-oldX,dy=p.y-oldY;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/14));
  p.x=oldX;p.y=oldY;
  for(let i=0;i<steps;i++){
    p.x+=dx/steps;p.y+=dy/steps;
    let best=r*r,bx,by;
    for(let j=0;j<walls.length;j++){
      const w=walls[j],next=walls[j+1];
      if(Math.abs(p.x-w.x)>r+26||Math.abs(p.y-w.y)>r+26)continue;
      let cx=w.x,cy=w.y;
      if(next){
        const vx=next.x-cx,vy=next.y-cy,len=vx*vx+vy*vy;
        if(len<26*26){
          const t=Math.max(0,Math.min(1,((p.x-cx)*vx+(p.y-cy)*vy)/len));
          cx+=vx*t;cy+=vy*t;
        }
      }
      const x=p.x-cx,y=p.y-cy;
      if(x*x+y*y<best){best=x*x+y*y;bx=cx;by=cy}
    }
    if(best<r*r){
      const d=Math.sqrt(best);
      p.x=bx+(d?(p.x-bx)/d:1)*r;p.y=by+(d?(p.y-by)/d:0)*r;
    }
    const cx=Math.max(-altarHalf,Math.min(altarHalf,p.x)),cy=Math.max(-altarHalf,Math.min(altarHalf,p.y));
    const gap=Math.hypot(p.x-cx,p.y-cy);
    if(gap<p.radius){
      p.x=gap?cx+(p.x-cx)*p.radius/gap:altarHalf+p.radius;
      if(gap)p.y=cy+(p.y-cy)*p.radius/gap;
    }
  }
}
export function clearRange(p,angle,limit){
  const dx=Math.cos(angle),dy=Math.sin(angle);
  let end=Math.min(limit,wallDistance(p,dx,dy));
  let near=0,far=end;
  for(const [pos,v] of [[p.x,dx],[p.y,dy]]){
    if(Math.abs(v)<1e-10){if(Math.abs(pos)>altarHalf)far=-1;continue}
    const a=(-altarHalf-pos)/v,b=(altarHalf-pos)/v;
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  }
  if(near<=far)end=near;
  for(const w of walls){
    const x=w.x-p.x,y=w.y-p.y;
    const along=x*dx+y*dy,side=x*dy-y*dx;
    if(along<0||Math.abs(side)>radius)continue;
    end=Math.min(end,Math.max(0,along-Math.sqrt(radius*radius-side*side)));
  }
  return end;
}

export function drawWalls(c){
  c.save();
  for(const [offset,r,color] of [[13,30,'#060b16aa'],[6,28,'#101722'],[0,25,'#354353'],[-5,23,'#101a26']]){
    c.fillStyle=color;c.beginPath();
    for(const {x,y} of walls){
      c.moveTo(x+r,y+offset);c.arc(x,y+offset,r,0,2*Math.PI);
    }
    c.fill();
  }
  for(const {x,y,tile} of walls){
    c.save();c.translate(x,y-6);
    c.rotate(x?Math.atan2(y,x):0);
    masonry[tile](c,-26,-15);
    c.restore();
  }
  for(const w of walls)if(w.end&&w.x)post(c,w.x-29,w.y-37);
  c.restore();
}
