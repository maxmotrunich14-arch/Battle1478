import {wallDistance} from './arena.js';
import {playerHitbox} from './units/hitbox.js';

// Two staggered parapets. The rectangle includes the visible stone face.
export const walls=[
  {x:-420,y:-210,w:240,h:64},
  {x:180,y:146,w:240,h:64}
];

export function blockMovement(p,oldX,oldY){
  const dx=p.x-oldX,dy=p.y-oldY;
  let earliest=1;
  let collided=false;
  for(const w of walls){
    // Match the same body rectangle used by arrow contacts, rather than the
    // wider circular movement radius. This prevents corner snagging on rolls.
    const l=w.x-playerHitbox.halfWidth,right=w.x+w.w+playerHitbox.halfWidth;
    const top=w.y-playerHitbox.offsetY-playerHitbox.halfHeight;
    const bottom=w.y+w.h-playerHitbox.offsetY+playerHitbox.halfHeight;
    let enter=-Infinity,exit=Infinity;
    for(const [origin,delta,min,max] of [[oldX,dx,l,right],[oldY,dy,top,bottom]]){
      if(Math.abs(delta)<1e-9){
        if(origin<=min||origin>=max){enter=Infinity;break}
        continue;
      }
      const a=(min-origin)/delta,b=(max-origin)/delta;
      enter=Math.max(enter,Math.min(a,b));
      exit=Math.min(exit,Math.max(a,b));
    }
    if(enter<=exit&&exit>=0&&enter>=0&&enter<earliest){earliest=enter;collided=true}
  }
  if(collided){
    const safe=Math.max(0,earliest-1e-4);
    p.x=oldX+dx*safe;
    p.y=oldY+dy*safe;
  }
}

export function clearRange(p,angle,limit){
  const dx=Math.cos(angle),dy=Math.sin(angle);
  let end=Math.min(limit,wallDistance(p,dx,dy));
  for(const w of walls){
    let near=0,far=end;
    for(const [a,d,min,max] of [[p.x,dx,w.x,w.x+w.w],[p.y,dy,w.y,w.y+w.h]]){
      if(Math.abs(d)<1e-9){
        if(a<min||a>max)far=-1;
      }else{
        const t=(min-a)/d,u=(max-a)/d;
        near=Math.max(near,Math.min(t,u));
        far=Math.min(far,Math.max(t,u));
      }
    }
    if(near<=far)end=near;
  }
  return end;
}

export function drawWalls(c){
  for(const w of walls){
    c.save();c.translate(w.x,w.y);
    const box=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height)};
    box(4,12,w.w+4,60,'#07111d70');
    box(0,0,w.w,64,'#111b28');
    for(let row=0;row<3;row++){
      for(let j=0;j<6;j++){
        const x=2+j*40,y=2+row*20;
        box(x,y,36,18,['#627782','#354656','#283949'][row]);
        box(x,y,34,3,['#92a1a1','#506273','#425363'][row]);
        box(x+32,y+4,4,14,'#14253966');
        box(x+5+(j*7+row*13)%20,y+8,6,3,'#18273755');
      }
    }
    for(const x of [0,206]){
      box(x,-5,34,70,'#15202b');box(x+3,-2,28,62,'#48596a');
      box(x+3,-2,28,21,'#71838b');box(x+3,-2,28,4,'#acb8b4');
      box(x+3,20,28,4,'#263749');box(x+3,52,28,4,'#253445');
      box(x+9,30,16,16,'#27313c');box(x+12,33,10,10,'#b88749');
      box(x+15,36,4,4,'#ffdc8c');
    }
    c.restore();
  }
}
