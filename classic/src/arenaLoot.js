const colors={honor:'#ffda37',fear:'#b467ff',magic:'#36baff',aim:'#ffffff'};
const bends={honor:-45,fear:50,magic:0,aim:0};

export function rewardsFor(u,hero,random=Math.random){
  const result=[];
  if(u.training||u.hp>0)return result;
  if((u.pack||u.column||u.line||u.muster)&&random()<.05)result.push('honor');
  if(u.fear||u.fearMeter?.scared)result.push('fear');
  if(u.killSource==='staff')result.push('magic');
  if(u.killSource==='bow')result.push('aim');
  return result;
}

export function createArenaLoot(random=Math.random){
  const balances={honor:0,fear:0,magic:0,aim:0};
  const flights=[];
  function drop(u,hero){
    for(const key of rewardsFor(u,hero,random)){
      const distance=Math.hypot(hero.x-u.x,hero.y-u.y);
      flights.push({key,x:u.x,y:u.y-18,age:0,duration:.38+Math.min(.48,distance/1700)});
    }
  }
  function update(dt){
    for(let i=flights.length-1;i>=0;i--){
      const p=flights[i];
      p.age+=dt;
      if(p.age<p.duration)continue;
      balances[p.key]++;
      flights.splice(i,1);
    }
  }
  function draw(c,hero,scale){
    c.save();
    c.globalCompositeOperation='lighter';
    const size=Math.max(4,2.8/scale);
    for(const p of flights){
      const dx=hero.x-p.x,dy=hero.y-p.y;
      const d=Math.hypot(dx,dy)||1;
      c.fillStyle=colors[p.key];
      for(let i=7;i>=0;i--){
        const t=p.age/p.duration-i*.018;
        if(t<0)continue;
        const arc=Math.sin(t*Math.PI),bend=bends[p.key]*arc;
        const x=p.x+dx*t*t-dy/d*bend,y=p.y+dy*t*t+dx/d*bend-55*arc;
        c.globalAlpha=(8-i)/10;
        c.beginPath();c.arc(x,y,size*(1-i*.09),0,Math.PI*2);c.fill();
        if(i===0){
          const glow=c.createRadialGradient(x,y,0,x,y,size*4);
          glow.addColorStop(0,colors[p.key]);glow.addColorStop(1,colors[p.key]+'00');
          c.fillStyle=glow;c.globalAlpha=.6;
          c.fillRect(x-size*4,y-size*4,size*8,size*8);
        }
      }
    }
    c.restore();
  }
  return {balances,drop,update,draw};
}
