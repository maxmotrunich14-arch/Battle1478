const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const boneIconUrl=new URL('../art/currencies/bone.png',import.meta.url).href;
const boneSprite=typeof Image==='undefined'?null:new Image();
if(boneSprite)boneSprite.src=boneIconUrl;

export function drawBone(c,x,y,angle,size){
  if(boneSprite?.complete&&boneSprite.naturalWidth){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    c.imageSmoothingEnabled=false;
    c.drawImage(boneSprite,-8,-8,16,16);
    c.restore();
    return;
  }
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  c.fillStyle='#392a30';
  c.fillRect(-6,-1.5,12,3);
  for(const side of [-1,1])for(const offset of [-1.5,1.5]){
    c.fillRect(side*5-2,offset-2,4,4);
  }
  c.fillStyle='#e9dfc5';
  c.fillRect(-6,-.8,12,1.6);
  for(const side of [-1,1])for(const offset of [-1.5,1.5]){
    c.fillRect(side*5-1,offset-1,2,2);
  }
  c.restore();
}

export function drawPile(c,p,time){
  const count=Math.min(6,p.amount);
  const bob=Math.sin(time*3+p.phase)*1.5;
  c.save();c.translate(p.x,p.y+bob);c.imageSmoothingEnabled=false;
  if(p.flight?.age>=0){
    const t=clamp(p.flight.age/p.flight.duration,0,1);
    c.scale(1-t*.48,1-t*.48);
    c.globalCompositeOperation='lighter';c.globalAlpha=.7*(1-t*.45);
    const glow=c.createRadialGradient(0,0,1,0,0,28*(1-t*.35));
    glow.addColorStop(0,'#fff1c8a8');glow.addColorStop(1,'#e9bd6500');
    c.fillStyle=glow;c.fillRect(-30,-30,60,60);
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
  c.fillStyle='#070b13a0';c.beginPath();c.ellipse(0,13,20+count*2,7,0,0,Math.PI*2);c.fill();
  for(let i=0;i<count;i++){
    const angle=p.angles[i%p.angles.length];
    const x=((i*17)%15)-7,y=((i*11)%11)-5;
    drawBone(c,x,y,angle,1.6+(i%2)*.18);
  }
  if(p.amount>=4){
    drawBone(c,0,-9,-.72,1.05);
    drawBone(c,0,-9,.72,1.05);
  }
  c.restore();
}

export function createBoneCurrency(onPickup=()=>{}){
  const piles=[],texts=[];
  let time=0;
  const currency={
    collected:0,onCollect:null,unlimited:false,
    get available(){return piles.reduce((sum,p)=>sum+p.amount,currency.collected)},
    get piles(){return piles},
    spend(amount){
      if(!Number.isSafeInteger(amount)||amount<=0)return false;
      if(currency.unlimited)return true;
      if(amount>currency.collected)return false;
      currency.collected-=amount;
      return true;
    },
    addDrop(x,y,amount=1){
      let pile=null,gapBest=Infinity;
      for(const candidate of piles){
        if(candidate.flight||candidate.fountain||candidate.remains)continue;
        const gap=Math.hypot(candidate.x-x,candidate.y-y);
        if(gap<58&&gap<gapBest){pile=candidate;gapBest=gap}
      }
      if(!pile){
        pile={x,y,amount:0,age:0,phase:Math.random()*Math.PI*2,
          angles:Array.from({length:6},()=>Math.random()*Math.PI)};
        piles.push(pile);
      }
      pile.amount+=amount;
      pile.age=0;
      pile.x+=(x-pile.x)*.18;pile.y+=(y-pile.y)*.18;
      return pile;
    },
    update(dt,hero,collect=false){
      time+=dt;
      if(collect&&hero?.hp&&piles.some(p=>!p.flight)){
        // Split merged drops only at collection time. Stagger arrivals by distance.
        const batch=[];
        for(const p of piles.slice())if(!p.flight){
          const count=p.amount;
          p.amount=1;
          batch.push(p);
          for(let n=1;n<count;n++){
            const angle=n*2.4;
            const piece={...p,x:p.x+12*Math.cos(angle),y:p.y+12*Math.sin(angle),phase:p.phase+angle};
            batch.push(piece);piles.push(piece);
          }
        }
        const distance=p=>Math.hypot(hero.x-p.x,hero.y+18-p.y);
        batch.sort((a,b)=>distance(a)-distance(b));
        const spacing=Math.min(.13,4/batch.length);
        batch.forEach((p,i)=>{
          p.flight={x:p.x,y:p.y,age:-i*spacing,duration:.85+Math.min(1.2,distance(p)/1800)};
        });
      }
      for(let i=piles.length-1;i>=0;i--){
        const p=piles[i];p.age+=dt;
        if(!p.flight)continue;
        const flight=p.flight;
        flight.age+=dt;
        if(flight.age<0)continue;
        const t=clamp(flight.age/flight.duration,0,1),ease=t*t*(3-2*t);
        const targetX=hero?.x??flight.x,targetY=(hero?.y??flight.y-18)+18;
        p.x=flight.x+(targetX-flight.x)*ease;
        p.y=flight.y+(targetY-flight.y)*ease-Math.sin(t*Math.PI)*48;
        if(t<1)continue;
        currency.collected+=p.amount;
        const total=(texts[0]?.amount??0)+p.amount;
        texts[0]={x:targetX,y:targetY-46,age:0,life:.9,amount:total,text:'+'+total};
        onPickup(p.amount,p);currency.onCollect?.(p.amount,p);
        piles.splice(i,1);
      }
      for(let i=texts.length-1;i>=0;i--){
        texts[i].age+=dt;
        texts[i].x=hero.x;texts[i].y=hero.y-48;
        if(texts[i].age>=texts[i].life)texts.splice(i,1);
      }
    },
    drawGround(c){for(const p of piles)drawPile(c,p,time)},
    draw(c,scale=1){
      if(!texts.length)return;
      c.save();c.font=`${Math.max(24,20/scale)}px "Russo One",Arial,sans-serif`;
      c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=5/scale;
      for(const t of texts){
        c.globalAlpha=Math.min(1,(t.life-t.age)*3.2);
        const y=t.y-t.age*48;
        c.strokeStyle='#16131b';c.fillStyle='#f1e2bb';
        c.strokeText(t.text,t.x,y);c.fillText(t.text,t.x,y);
      }
      c.restore();
    },
    reset(){piles.length=0;texts.length=0;time=0;currency.collected=0;currency.unlimited=false}
  };
  return currency;
}

export const boneCurrency=createBoneCurrency();
