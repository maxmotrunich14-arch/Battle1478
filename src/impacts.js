// A shared seed gives each client the same spray and landing positions.
function burst(hit,start){
  let state=hit.seed;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const drops=Array.from({length:24},(_,i)=>{
    const angle=hit.angle+(rand()-.5)*(i<12?6.28:1.95);
    const reach=i<12?rand()*19:22+rand()*61;
    return {x:hit.footX+Math.cos(angle)*reach,y:hit.footY+Math.sin(angle)*reach*.64,
      size:i<12?7+Math.floor(rand()*6):3+Math.floor(rand()*5),
      lift:12+rand()*39,land:180+reach*2+rand()*130};
  });
  return {...hit,start,drops};
}

function pixel(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(Math.round((x-w/2)/3)*3,Math.round((y-h/2)/3)*3,w,h);
}

function flash(c,b,t){
  const variant=(b.seed-1)%3;
  const rays=[8,24,13][variant];
  const fade=1-t;
  c.globalAlpha=1-t*t;
  for(let i=0;i<rays;i++){
    const angle=b.angle+(variant===2?(i-6)*.23:i*2*Math.PI/rays);
    const radius=variant===1?9+35*t:6+(i%2?32:57)*(1-fade*fade);
    const length=variant===1?1:Math.ceil(fade*(i%2?4:7));
    for(let j=0;j<length;j++){
      const d=radius-4*j;
      const color=j===0?'#fff8d5':j<3?'#ffb345':'#f43732';
      pixel(c,b.x+d*Math.cos(angle),b.y+d*Math.sin(angle),j?4:6,j?4:6,color);
    }
  }
  if(t<.48){
    const size=3*Math.ceil(10*(.48-t));
    pixel(c,b.x,b.y,size*2,size,'#ff7938');
    pixel(c,b.x,b.y,size,size*2,'#ffb654');
    pixel(c,b.x,b.y,size,size,'#fffde4');
  }
}

export function createImpacts(){
  const active=[];
  return {
    add(hit,now){
      active.push(burst(hit,now));
      if(active.length>64)active.shift();
    },
    ground(c,now){
      while(active.length&&now-active[0].start>=15000)active.shift();
      c.save();
      for(const b of active){
        const age=now-b.start;
        c.globalAlpha=Math.min(1,(15000-age)/3500);
        for(const d of b.drops){
          if(age<d.land)continue;
          const w=d.size,h=Math.ceil(w*.6);
          pixel(c,d.x,d.y,w+3,h+3,'#390c1c');
          pixel(c,d.x,d.y,w,h,age<1800?'#b41432':'#801427');
          if(w>7)pixel(c,d.x-2,d.y-2,4,3,'#df3243');
        }
      }
      c.restore();
    },
    air(c,now){
      c.save();
      for(const b of active){
        const age=Math.max(0,now-b.start);
        if(age>500)continue;
        c.globalAlpha=1;
        for(const d of b.drops){
          const t=age/d.land;
          if(t>=1)continue;
          const x=b.x+(d.x-b.x)*t,y=b.y+(d.y-b.y)*t-4*d.lift*t*(1-t);
          const w=Math.ceil(d.size*.65);
          pixel(c,x,y,w+2,w+2,'#650e29');
          pixel(c,x,y,w,w,t<.45?'#ff4653':'#c91535');
        }
        if(age<230)flash(c,b,age/230);
      }
      c.restore();
    }
  };
}
