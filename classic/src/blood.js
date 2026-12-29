import { TAU } from './arena.js';
import { player } from './player.js';
import { sfx } from './audio.js';

// Pixel blood: short sprays on every hit, one growing puddle per death.
// Puddles are drawn flat on the floor (squashed vertically) and are magnetically
// pulled toward the hero when they enter pickup range.
const SQUASH=.52,GRAVITY=760;
const MAX_PARTICLES=340,MAX_FLECKS=180,MAX_PUDDLES=56,PUDDLE_MAX=98;
const SOAK_TIME=.28,BLOB_POINTS=44;
const DROPS=['#a8132d','#c91d3a','#e2324c','#ff5d6a'];
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=list=>list[Math.floor(Math.random()*list.length)];

// An irregular outline made from a few harmonics, normalised to reach 1.0.
function makeBlob(){
  const waves=[
    {k:2,a:rand(.05,.13),p:rand(0,TAU)},
    {k:3,a:rand(.04,.11),p:rand(0,TAU)},
    {k:4,a:rand(.03,.08),p:rand(0,TAU)},
    {k:5,a:rand(.02,.055),p:rand(0,TAU)},
    {k:7,a:rand(.01,.03),p:rand(0,TAU)}
  ];
  const radii=[];
  let top=0;
  for(let i=0;i<BLOB_POINTS;i++){
    const angle=i/BLOB_POINTS*TAU;
    let r=1;
    for(const w of waves)r+=w.a*Math.cos(w.k*angle+w.p);
    r=Math.max(.45,r);
    radii.push(r);
    if(r>top)top=r;
  }
  return radii.map(r=>r/top);
}

function makeSatellites(){
  return Array.from({length:Math.round(rand(3,5))},()=>({
    a:rand(0,TAU),d:rand(1.08,1.4),s:rand(2,5)
  }));
}

export function createBlood({collectible=true,magnetRange=65}={}){
  const particles=[],flecks=[],puddles=[],streamers=[],texts=[];
  const blood={
    collected:0,onCollect:null,
    get available(){
      return puddles.reduce((sum,p)=>sum+(p.soak?0:p.amount),blood.collected);
    },
    spend(amount){
      if(!Number.isSafeInteger(amount)||amount<=0||amount>blood.collected)return false;
      blood.collected-=amount;
      return true;
    },
    get puddles(){return puddles},
    get particles(){return particles},
    spray(x,y,dir,big=false){
      const count=big?Math.round(rand(22,30)):Math.round(rand(7,11));
      const spread=big?.95:.55;
      for(let i=0;i<count;i++){
        if(particles.length>=MAX_PARTICLES)particles.shift();
        const angle=dir+rand(-spread,spread);
        const speed=rand(70,big?330:220);
        particles.push({
          x:x+rand(-5,5),y:y+rand(-4,4),z:rand(4,14),
          vx:Math.cos(angle)*speed,
          vy:Math.sin(angle)*speed*.72,
          vz:rand(70,big?320:170)*(big?1:.9),
          size:rand(4,big?10:7.5),
          color:pick(DROPS),
          heavy:big&&Math.random()<.3
        });
      }
      sfx.splat(x,y,player,big);
    },
    addPuddle(x,y){
      let best=null,bestGap=Infinity;
      for(const p of puddles){
        if(p.soak)continue;
        const gap=Math.hypot(p.x-x,p.y-y);
        if(gap<p.targetR+58&&gap<bestGap){best=p;bestGap=gap}
      }
      if(!best){
        const base=rand(25,33);
        best={
          x,y,amount:1,base,
          r:8,targetR:base,age:0,soak:0,
          blob:makeBlob(),satellites:makeSatellites()
        };
        puddles.push(best);
        if(puddles.length>MAX_PUDDLES)puddles.shift();
        return best;
      }
      // A death next to an old stain feeds it; the puddle grows with every kill.
      best.amount++;
      best.age=Math.min(best.age,.2);
      const pull=Math.min(.28,18/(best.targetR+20));
      best.x+=(x-best.x)*pull;
      best.y+=(y-best.y)*pull;
      best.targetR=Math.min(PUDDLE_MAX,best.base*Math.sqrt(best.amount));
      // Puddles that have grown into each other become one big stain.
      for(let i=puddles.length-1;i>=0;i--){
        const other=puddles[i];
        if(other===best||other.soak)continue;
        const gap=Math.hypot(other.x-best.x,other.y-best.y);
        if(gap<best.targetR*.72+other.targetR*.5){
          const total=best.amount+other.amount;
          const weight=other.amount/total;
          best.x+=(other.x-best.x)*weight;
          best.y+=(other.y-best.y)*weight;
          best.base=(best.base*best.amount+other.base*other.amount)/total;
          best.amount=total;
          puddles.splice(i,1);
        }
      }
      best.targetR=Math.min(PUDDLE_MAX,best.base*Math.sqrt(best.amount));
      return best;
    },
    update(dt,hero){
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];
        p.vz-=GRAVITY*dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
        if(p.z>0)continue;
        particles.splice(i,1);
        if(flecks.length>=MAX_FLECKS)flecks.shift();
        flecks.push({x:p.x,y:p.y+rand(-3,3),s:p.size*rand(.8,1.4),age:0,life:rand(2.2,5),color:p.color});
      }
      for(let i=flecks.length-1;i>=0;i--){
        flecks[i].age+=dt;
        if(flecks[i].age>=flecks[i].life)flecks.splice(i,1);
      }
      for(let i=puddles.length-1;i>=0;i--){
        const p=puddles[i];
        p.age+=dt;
        if(p.soak){
          p.soak+=dt;
          const t=Math.min(1,p.soak/SOAK_TIME),ease=t*t*(3-2*t);
          if(p.pullFrom&&hero?.hp){
            p.x=p.pullFrom.x+(hero.x-p.pullFrom.x)*ease;
            p.y=p.pullFrom.y+(hero.y+12-p.pullFrom.y)*ease-Math.sin(t*Math.PI)*54;
          }
          if(p.soak>=SOAK_TIME)puddles.splice(i,1);
          continue;
        }
        p.r+=(p.targetR-p.r)*(1-Math.exp(-11*dt));
        if(!collectible||!hero?.hp||p.age<=.2)continue;
        // Draw blood and streamers toward the hero once they enter magnet range.
        const gx=hero.x-p.x,gy=hero.y+18-p.y;
        const reach=magnetRange+Math.min(20,Math.sqrt(p.amount)*4);
        if(gx*gx+gy*gy<reach*reach)blood.soak(p,hero);
      }
      for(let i=streamers.length-1;i>=0;i--){
        streamers[i].age+=dt;
        if(streamers[i].age>=streamers[i].dur)streamers.splice(i,1);
      }
      for(let i=texts.length-1;i>=0;i--){
        texts[i].age+=dt;
        if(texts[i].age>=texts[i].life)texts.splice(i,1);
      }
    },
    soak(p,hero){
      if(p.soak)return;
      p.soak=.0001;
      p.pullFrom={x:p.x,y:p.y};
      blood.collected+=p.amount;
      const count=Math.min(12,3+p.amount*2);
      for(let i=0;i<count;i++){
        const angle=rand(0,TAU),r=p.targetR*Math.sqrt(Math.random())*.65;
        streamers.push({
          sx:p.x+Math.cos(angle)*r,sy:p.y+Math.sin(angle)*r*SQUASH,
          age:-rand(0,.09),dur:rand(.22,.38),
          size:rand(4,8),color:pick(DROPS)
        });
      }
      texts.push({x:hero.x,y:hero.y-64,age:0,life:.9,text:'+'+p.amount});
      sfx.bloodPickup();
      blood.onCollect?.(p.amount,p);
    },
    drawGround(c){
      for(const f of flecks){
        const left=1-f.age/f.life;
        c.globalAlpha=left*.82;
        c.fillStyle=f.color;
        c.beginPath();
        c.ellipse(f.x,f.y,f.s*.55,f.s*.28,0,0,TAU);
        c.fill();
      }
      for(const p of puddles)drawPuddle(c,p);
      c.globalAlpha=1;
    },
    draw(c,scale=1){
      for(const p of particles){
        if(p.z>3){
          c.globalAlpha=Math.min(.28,.05+p.z/900);
          c.fillStyle='#2a0610';
          c.beginPath();
          c.ellipse(p.x,p.y,p.size*.75,p.size*.3,0,0,TAU);
          c.fill();
        }
        const py=p.y-p.z,s=p.size;
        c.globalAlpha=1;
        c.fillStyle='#4a0717';
        c.fillRect(p.x-s/2-1.4,py-s/2-1.4,s+2.8,s+2.8);
        c.fillStyle=p.color;
        c.fillRect(p.x-s/2,py-s/2,s,s);
        if(s>=6.5){
          c.fillStyle='#ffb0b3';
          c.fillRect(p.x-s/2+s*.14,py-s/2+s*.14,s*.3,s*.3);
        }
      }
      for(const s of streamers){
        if(s.age<0)continue;
        const t=Math.min(1,s.age/s.dur);
        const x=s.sx+(player.x-s.sx)*t*t;
        const y=s.sy+(player.y-16-s.sy)*t*t-Math.sin(t*Math.PI)*34;
        const size=s.size*(1-.3*t);
        c.globalAlpha=Math.min(1,(1-t)*5);
        c.fillStyle='#4a0717';
        c.fillRect(x-size/2-1.2,y-size/2-1.2,size+2.4,size+2.4);
        c.fillStyle=s.color;
        c.fillRect(x-size/2,y-size/2,size,size);
      }
      c.globalAlpha=1;
      if(!texts.length)return;
      c.save();
      c.font=`bold ${Math.max(26,22/scale)}px monospace`;
      c.textAlign='center';c.textBaseline='middle';
      c.lineJoin='round';c.lineWidth=5/scale;
      for(const t of texts){
        c.globalAlpha=Math.min(1,(t.life-t.age)*3.2);
        const y=t.y-t.age*48;
        c.strokeStyle='#2a0912';
        c.fillStyle='#ff6a74';
        c.strokeText(t.text,t.x,y);
        c.fillText(t.text,t.x,y);
      }
      c.restore();
    },
    reset(){
      particles.length=0;flecks.length=0;puddles.length=0;
      streamers.length=0;texts.length=0;
      blood.collected=0;
    }
  };
  return blood;
}

function trace(c,p,radius,extra){
  c.beginPath();
  for(let i=0;i<BLOB_POINTS;i++){
    const angle=i/BLOB_POINTS*TAU;
    const r=p.blob[i]*radius+extra;
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.closePath();
}

function drawPuddle(c,p){
  const fade=Math.min(1,p.age/.12);
  const shrink=p.soak?Math.max(0,1-p.soak/SOAK_TIME):1;
  if(shrink<=0)return;
  const radius=p.r*shrink;
  const alpha=fade*(p.soak?Math.min(1,shrink*1.6):1);
  c.save();
  c.globalAlpha=alpha;
  c.translate(p.x,p.y);
  c.scale(1,SQUASH);
  // Dark clotted rim, then the glossy liquid body.
  trace(c,p,radius,2.6);
  c.fillStyle='#450615';
  c.fill();
  const body=c.createLinearGradient(-radius,-radius,radius*.4,radius);
  body.addColorStop(0,'#b81b36');
  body.addColorStop(.55,'#93122b');
  body.addColorStop(1,'#740d22');
  trace(c,p,radius,0);
  c.fillStyle=body;
  c.fill();
  // Soft sheen near the upper-left edge.
  c.globalAlpha=alpha*.24;
  c.fillStyle='#ff8f96';
  c.beginPath();c.ellipse(-radius*.3,-radius*.32,radius*.3,radius*.15,-.35,0,TAU);c.fill();
  c.globalAlpha=alpha*.38;
  c.fillStyle='#ffd9da';
  c.beginPath();c.ellipse(-radius*.42,-radius*.4,radius*.1,radius*.045,-.35,0,TAU);c.fill();
  // Small random satellites around the main stain.
  for(const s of p.satellites){
    const x=Math.cos(s.a)*s.d*radius,y=Math.sin(s.a)*s.d*radius;
    const size=s.s*Math.min(1,radius/p.targetR+.25)*(p.soak?shrink:1);
    c.globalAlpha=alpha;
    c.fillStyle='#450615';
    c.beginPath();c.arc(x,y,size+1.6,0,TAU);c.fill();
    c.fillStyle='#95122b';
    c.beginPath();c.arc(x,y,size,0,TAU);c.fill();
  }
  c.restore();
}

// Blood pickup remains a separate resource; shop purchases use boneCurrency only.
export const blood=createBlood({collectible:true,magnetRange:65});
