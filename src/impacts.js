import {ink} from './art/pixels.js';
const lifetime=22000;
const wet=['#3b1020','#720f25','#a5102b','#c01934','#e43845','#ff9276'];
const dry=['#200f18','#350f1a','#491323','#581824','#6a1d29','#812936'];
const stages=Array.from({length:41},(_,step)=>wet.map((color,i)=>{
  const channels=[1,3,5].map(j=>{
    const a=parseInt(color.slice(j,j+2),16),b=parseInt(dry[i].slice(j,j+2),16);
    return Math.round(a+(b-a)*step/40);
  });
  return `rgb(${channels.join(',')})`;
}));

export function bloodPattern(hit){
  let state=Math.imul(hit.seed,0x9e3779b1);
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const units=Math.min(20,Math.max(1,hit.damage??4));
  const power=.22+.26*Math.sqrt(units);
  const drops=[];
  function drop(angle,reach,r,lift,tail){
    const x=Math.cos(angle)*reach*power,y=Math.sin(angle)*reach*power*.82;
    const land=155+lift*2+reach*.85+rand()*42;
    drops.push({x,y,r:Math.max(1,r*power),lift:lift*power,land,tail,noise:rand()*30});
  }
  // A pool at the feet and tapered jets continuing along the attack vector.
  const tilt=hit.angle;
  drop(tilt,0,20,8,0);
  for(let i=0;i<3+units;i++)drop(tilt+i*2.4,4+rand()*17,5+rand()*8,6+rand()*16,0);
  for(let i=0;i<1+Math.ceil(units/2);i++){
    const a=tilt+(i===0?0:(i%2?1:-1)*(.23+rand()*.68));
    const length=i===0?Math.min(151,157/power):55+rand()*48;
    for(let j=0;j<6;j++){
      const t=(j+rand()*.7)/6;
      drop(a+(rand()-.5)*.09,14+length*t,2+rand()*2+(1-t)*5,18+t*18+rand()*5,i===0?15:7);
    }
  }
  for(let i=0;i<4+units*2;i++)drop(tilt+(rand()-.5)*2.4,24+rand()*90,1+rand()*1.5,10+rand()*33,2);
  return {drops,power};
}

function burst(hit,start){
  // One texel represents two world units. Reuse the finished stain until it dries.
  const canvas=document.createElement('canvas');
  canvas.width=192;canvas.height=144;
  return {...hit,...bloodPattern(hit),start,canvas,frame:-1};
}

function paintStain(b,age){
  const drying=Math.max(0,Math.min(40,Math.floor((age-3400)/250)));
  const frame=age<3400?Math.floor(age/60):57+drying;
  if(frame===b.frame)return;
  b.frame=frame;
  const c=b.canvas.getContext('2d'),palette=stages[drying];
  c.clearRect(0,0,192,144);
  // Each landed droplet becomes an uneven, chunky pixel pool, not a smooth oval.
  for(const d of b.drops){
    const elapsed=age-d.land;
    if(elapsed<0)continue;
    const growth=1-(1-Math.min(1,elapsed/(1400+d.r*85)))**2;
    const radius=Math.max(.65,d.r*(.28+.72*growth)*.5);
    const cx=96+Math.round(d.x/2),cy=72+Math.round(d.y/2);
    const rx=Math.max(1,radius*(1.05+.22*Math.sin(d.noise)));
    const ry=Math.max(.7,radius*(.62+.2*Math.cos(d.noise*.7)));
    const rows=Math.ceil(ry),seed=Math.floor(d.noise*997);
    for(let row=-rows;row<=rows;row++){
      const profile=Math.sqrt(Math.max(0,1-(row/ry)**2));
      const wobble=.72+.28*Math.sin(seed+row*1.71)+.12*Math.sin(seed*.31+row*3.7);
      const half=rx*profile*wobble;
      if(half<.55){
        if((row+seed)%3===0){c.fillStyle=palette[3];c.fillRect(cx,cy+row,1,1)}
        continue;
      }
      const left=Math.floor(cx-half),right=Math.ceil(cx+half);
      // Gaps and protruding pixels break the contour into small irregular lobes.
      let x=left;
      while(x<=right){
        const edge=x-left<2||right-x<2;
        const hash=Math.sin((x+seed*13.1)*12.9898+(row+seed)*78.233)*43758.5453;
        const noise=hash-Math.floor(hash);
        if(edge&&noise<.2){x+=1;continue}
        const depth=Math.abs((x-cx)/Math.max(1,half));
        const color=depth<.28&&Math.abs(row)<ry*.36?palette[4]:depth<.58?palette[2]:palette[1];
        c.fillStyle=color;
        const chunk=1+(noise>.76&&x<right-1?1:0);
        c.fillRect(x,cy+row,Math.min(chunk,right-x+1),1);
        x+=chunk;
      }
      // Tiny satellite pixels make the rim look splashed rather than stamped.
      const mote=Math.sin(seed*4.1+row*9.7);
      if(Math.abs(row)<rows*.78&&mote>.58){
        const side=mote>.82?1:-1;
        c.fillStyle=palette[mote>.82?3:2];
        c.fillRect(cx+side*(Math.ceil(half)+1),cy+row,1,1);
      }
    }
    if(d.r>4&&elapsed>180){
      // One short, broken run-off trail points away from the impact.
      const tx=-Math.sign(d.x||1),ty=-Math.sign(d.y||0);
      const length=Math.min(5,Math.ceil(radius*.55));
      for(let i=1;i<=length;i++){
        if(Math.sin(seed+i*5.3)<-.18)continue;
        c.fillStyle=i<3?palette[2]:palette[1];
        c.fillRect(cx+tx*i,cy+ty*i,1,1);
      }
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
    for(const offset of [-.65,.72,.03]){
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
    collect(now){
      const stains=active.filter(b=>!b.bone&&b.collectedAt==null&&now-b.start<lifetime);
      for(const b of stains)b.collectedAt=now;
      return stains.map(b=>({x:b.footX,y:b.footY,seed:b.seed}));
    },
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
        c.globalAlpha=Math.min(1,(lifetime-age)/4500)*(b.collectedAt==null?1:Math.max(0,1-(now-b.collectedAt)/1700));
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
