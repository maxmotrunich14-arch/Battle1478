import {ink} from './art/pixels.js';
const lifetime=22000;
const wet=['#301822','#55192a','#782135','#932c39','#b44846','#d87b61'];
const dry=['#260e19','#430e1b','#651023','#801426','#991a29','#ad2934'];

function burst(hit,start){
  let state=Math.imul(hit.seed,0x9e3779b1);
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const power=hit.lethal?1.35:Math.min(1.15,.56+.095*(hit.damage??4));
  const drops=[];
  function drop(angle,reach,r,lift,tail){
    const x=Math.cos(angle)*reach*power,y=Math.sin(angle)*reach*power*.72;
    const land=155+lift*3+reach*.94+rand()*65;
    drops.push({x,y,r:Math.max(1,r*power),lift:lift*power,land,tail,noise:rand()*30});
  }
  // A dense core, broken directional jets and a lighter reverse spray.
  const spread=[.42,1.08,.74,1.55,.56][hit.seed%5];
  const tilt=hit.angle+(rand()-.5)*.6;
  drop(tilt,12,14+rand()*6,8,0);
  for(let i=0;i<10;i++)drop(tilt+i*2.4,5+rand()*23,4+rand()*8,6+rand()*24,0);
  for(let i=0;i<4+power*3;i++){
    const a=tilt+(i<2?Math.PI+(rand()-.5)*1.7:(rand()-.5)*2*spread);
    const length=(i<2?32:65)+rand()*51;
    for(let j=0;j<6;j++){
      const t=(j+rand()*.7)/6;
      drop(a+(rand()-.5)*.18,15+length*t,1+rand()*3+(1-t)*3,12+rand()*29+t*14,j===4?9:3);
    }
  }
  for(let i=0;i<24*power;i++)drop(tilt+(rand()-.5)*4.5,24+rand()*100,1+rand()*1.5,15+rand()*58,2);
  // One texel represents two world units. Reuse the finished stain until it dries.
  const canvas=document.createElement('canvas');
  canvas.width=192;canvas.height=144;
  return {...hit,start,drops,canvas,power,frame:-1};
}

function paintStain(b,age){
  const frame=age<1100?Math.floor(age/50):age<5500?22:23;
  if(frame===b.frame)return;
  b.frame=frame;
  const c=b.canvas.getContext('2d'),palette=frame===23?dry:wet;
  c.clearRect(0,0,192,144);
  // Outline all lobes together so overlapping drops merge into a single pool.
  for(let layer=0;layer<3;layer++)for(const d of b.drops){
    const elapsed=age-d.land;
    if(elapsed<0)continue;
    const growth=Math.min(1,elapsed/(35+d.r*18));
    const radius=d.r*(.58+.42*growth)*.5;
    const x=96+Math.round(d.x/2),y=72+Math.round(d.y/2);
    if(radius<1.6){
      if(layer===0){
        c.fillStyle=palette[d.noise>15?2:3];
        c.fillRect(x,y,Math.ceil(radius),1);
      }
      continue;
    }
    const rx=radius*(1.25-layer*.24),ry=Math.max(1,radius*(.75-layer*.16));
    c.fillStyle=palette[layer];
    for(let line=-Math.floor(ry);line<=ry;line++){
      const half=rx*Math.sqrt(1-(line/ry)**2);
      const shift=Math.round(Math.sin(d.noise+line*.85)*rx*.22);
      c.fillRect(x+shift-Math.round(half),y+line,1+2*Math.round(half),1);
    }
  }
  for(const d of b.drops){
    if(age<d.land||d.r<4)continue;
    const x=96+Math.round(d.x/2),y=72+Math.round(d.y/2);
    const w=Math.ceil(d.r*.32);
    c.fillStyle=palette[3];
    c.fillRect(x-w,y-1,w+1,1);
    if(d.noise>11){
      c.fillStyle=palette[4];
      c.fillRect(x-w,y-1,w,1);
      c.fillStyle=palette[5];
      c.fillRect(x-w,y-1,1,1);
    }
  }
}

function dot(c,x,y,r,color){
  c.fillStyle=color;
  x=2*Math.round(x/2);y=2*Math.round(y/2);
  c.fillRect(x-r,y-r+1,2*r,Math.max(2,2*r-2));
  if(r>1)c.fillRect(x-r+1,y-r,2*r-2,2*r);
}

function spray(c,b,age){
  for(const d of b.drops){
    const t=age/d.land;
    const dx=b.footX+d.x-b.x,dy=b.footY+d.y-b.y;
    if(t>=1){
      // Tiny secondary splashes kick back up on contact with the floor.
      const u=(age-d.land)/135;
      if(u<1&&d.r>5){
        for(const sign of [-1,1])dot(c,b.x+dx+sign*u*d.r*1.5,b.y+dy-32*u*(1-u),1,wet[4]);
      }
      continue;
    }
    const size=Math.max(1,Math.round(Math.min(d.tail?4:3,d.r*.47)));
    const tail=Math.ceil((d.tail||3)*(1-t));
    for(let j=tail;j>=0;j--){
      const f=Math.max(0,t-j*.021);
      const travel=1-(1-f)**2.6;
      const x=b.x+dx*travel,y=b.y+dy*travel-4*d.lift*f*(1-f);
      const r=Math.max(1,Math.round(size*(1-j/(tail+1))));
      if(r>2)dot(c,x,y+1,r,wet[1]);
      dot(c,x,y,r,wet[j>2?2:t<.55&&d.noise>12?4:3]);
      if(!j&&r>=3&&d.noise>19)dot(c,x-1,y-2,1,wet[5]);
    }
  }
  if(age<115){
    const t=age/115;
    for(const offset of [-1.25,1.88,.1,3.24]){
      const a=b.angle+offset;
      for(let j=0;j<7*(1-t);j++){
        const r=(t*27+j*2)*b.power;
        dot(c,b.x+r*Math.cos(a),b.y+r*Math.sin(a),j<3?2:1,j<3?'#fff1c4':'#ff7952');
      }
    }
  }
}

export function createImpacts(){
  const active=[];
  return {
    add(hit,now){
      active.push(hit.bone?{...hit,start:now}:burst(hit,now));
      if(active.length>64)active.shift();
    },
    ground(c,now){
      while(active.length&&now-active[0].start>=lifetime)active.shift();
      c.save();
      c.imageSmoothingEnabled=false;
      for(const b of active){
        const age=now-b.start;
        if(age<150||b.bone)continue;
        paintStain(b,age);
        c.globalAlpha=Math.min(1,(lifetime-age)/4500);
        c.drawImage(b.canvas,Math.round(b.footX)-192,Math.round(b.footY)-144,384,288);
      }
      c.restore();
    },
    air(c,now){
      c.save();
      for(const b of active){
        const age=Math.max(0,now-b.start);
        if(b.bone){
          if(age>380)continue;
          const t=age/380;
          for(let i=0;i<12;i++){
            const a=b.angle+Math.sin(i*17)*1.6,r=(22+i*4)*t;
            dot(c,b.x+Math.cos(a)*r,b.y+Math.sin(a)*r-110*t*(1-t),2*(1-t),i%2?ink.b:ink.w);
          }
        }else if(age<750)spray(c,b,age);
      }
      c.restore();
    }
  };
}
