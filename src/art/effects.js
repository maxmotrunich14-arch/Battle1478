import {ink} from './pixels.js';

export function drawBraziers(c,fires,time,glow){
  const frame=Math.floor(time*12);
  fires.forEach(([x,y],i)=>{
    c.save();c.translate(x,y);
    glow(c,0,-6,70+5*Math.sin(time*6+i),'#ec89495c');
    glow(c,0,-6,26,'#fc963aad');
    // The outer flame, core and embers share the same stepped animation.
    for(let j=-4;j<=4;j++){
      const h=Math.round(9-1.45*Math.abs(j)+2*Math.sin(frame*.8+i+j*4));
      for(let k=0;k<h;k++){
        const bend=Math.round(Math.sin(frame*.5+k*.6+i)*k*.25);
        c.fillStyle=k>h-3?ink.f:k>h-5?'#f7b858':ink.w;
        c.fillRect(2*(j+bend),-2*k,2,2);
      }
    }
    for(let j=0;j<4;j++){
      const t=(frame+j*7+i*9)%24;
      c.fillStyle=t>16?ink.v:ink.f;
      c.fillRect(2*Math.round(4*Math.sin(i+j*3+t*.25)),-12-t,2,2);
    }
    c.fillStyle=ink.k;c.fillRect(-11,2,23,5);c.fillRect(-8,6,17,4);
    c.fillStyle=ink.o;c.fillRect(-10,3,21,2);c.fillStyle=ink.b;c.fillRect(-8,3,8,1);
    c.restore();
  });
}

export function drawSpell(c,{a,b,radius,color,life}){
  const t=Math.min(1,Math.max(0,1-life/.32));
  c.save();
  c.globalAlpha=1-t;
  c.strokeStyle=color;c.lineWidth=3;
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  const reach=(radius||25)*(.36+.64*t);
  c.fillStyle=color;
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8,dist=reach*(i%2?.8:1);
    const x=Math.round((b.x+Math.cos(angle)*dist)/2)*2;
    const y=Math.round((b.y+Math.sin(angle)*dist)/2)*2;
    c.fillRect(x-2,y-2,4,4);
    if(i%4===0){c.fillRect(x-1,y-6,2,12);c.fillRect(x-4,y-1,8,2)}
  }
  c.restore();
}
