import {wallDistance} from './arena.js';

// Overlapping round stones form the same silhouette for arrows and player collision.
export const walls=[];
for(const sx of [-1,1])for(const sy of [-1,1]){
  for(let i=0;i<=21;i++){
    const t=.12+i*.63/21;
    walls.push({x:sx*840*Math.cos(t),y:sy*840*Math.sin(t),end:i===0||i===21});
  }
}
for(let i=-4;i<=4;i++)walls.push({x:0,y:i*23,end:Math.abs(i)===4});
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
  }
}
export function clearRange(p,angle,limit){
  const dx=Math.cos(angle),dy=Math.sin(angle);
  let end=Math.min(limit,wallDistance(p,dx,dy));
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
    for(const {x,y} of walls){c.moveTo(x+r,y+offset);c.arc(x,y+offset,r,0,2*Math.PI)}
    c.fill();
  }
  for(const [i,{x,y,end}] of walls.entries()){
    c.save();c.translate(x,y-6);
    c.rotate(x?Math.atan2(y,x):0);
    c.fillStyle=i%2?'#465665':'#516471';c.fillRect(-21,-11,42,22);
    c.fillStyle='#85959a';c.fillRect(-21,-11,42,3);
    c.fillStyle='#263442';c.fillRect(-17,-6,34,12);
    c.fillStyle='#394958';c.fillRect(-16,-4,30,10);
    if(end){
      c.rotate(Math.PI/4);
      for(const [r,col] of [[20,'#101725'],[17,'#b28b51'],[14,'#363647'],[8,'#c15b22'],[5,'#ffda82']]){
        c.fillStyle=col;c.fillRect(-r,-r,r*2,r*2);
      }
    }
    c.restore();
  }
  c.restore();
}
