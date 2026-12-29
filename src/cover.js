import {wallDistance} from './arena.js';

// Two staggered parapets. The rectangle includes the visible stone face.
export const walls=[
  {x:-420,y:-210,w:240,h:64},
  {x:180,y:146,w:240,h:64}
];

export function blockMovement(p,oldX,oldY){
  const r=p.radius;
  for(const w of walls){
    const l=w.x-r,right=w.x+w.w+r,top=w.y-r,bottom=w.y+w.h+r;
    if(p.x<=l||p.x>=right||p.y<=top||p.y>=bottom)continue;
    if(oldX<=l)p.x=l;
    else if(oldX>=right)p.x=right;
    else p.y=oldY<=top?top:bottom;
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
