export const regroup={delay:10,minimum:3,join:200,duration:3,bonus:1.1};
export const rectangle={min:10,max:20,hp:1.2,speed:.8,radius:12};
export const crowd={radius:46,range:350};
export const formationRows=count=>count>12?3:2;

export function outOfCombat(u,targets){
  return !u.duel&&!u.lunge&&targets.every(t=>Math.hypot(t.x-u.x,t.y-u.y)>u.type.fightRange);
}

// Find the densest cluster of available soldiers, preferring the nearer one on ties.
export function findRallyPoint(leader,soldiers,range,minimum=2){
  if(soldiers.length<minimum)return null;
  let best=null,count=1,distance=Infinity;
  for(const center of soldiers){
    let size=0;
    for(const u of soldiers)if(Math.hypot(u.x-center.x,u.y-center.y)<=range)size++;
    const d=Math.hypot(leader.x-center.x,leader.y-center.y);
    if(size>count||(size===count&&size>=2&&d<distance)){
      best=center;count=size;distance=d;
    }
  }
  return count>=minimum?best:null;
}

export function rectangleSlot(i,count){
  const columns=Math.ceil(count/formationRows(count));
  const rank=Math.floor(i/columns),column=i-rank*columns;
  const size=Math.min(columns,count-rank*columns);
  const across=(Math.ceil(column/2)*(column%2?-1:1)+(columns%2-size%2)/2)*52;
  return {back:rank*56,across};
}

export function formRectangle(members,leader,escort=false){
  if(!members.includes(leader)||!(escort||leader.type.brave||leader.type.veteran))
    throw new Error('Прямоугольный отряд требует храбреца или ветерана');
  const line=[leader,...members.filter(u=>u!==leader)];
  const places=new Map(line.map((u,i)=>[u,rectangleSlot(i,line.length)]));
  const pack={tactic:'assault',formation:'rectangle',members,line,places,capacity:line.length,phase:'march',waiting:true,
    leader,veteran:!!leader.type.veteran,target:null,engaged:false};
  for(const u of members)u.pack=pack;
  return pack;
}

// A vacancy propagates towards the rear, never sideways along the same rank.
export function fillVacancies(pack){
  const {places,members}=pack;
  if(!places||places.size===members.length)return;
  const live=new Set(members),holes=[];
  for(const [u,place] of places){
    if(live.has(u))continue;
    holes.push(place);
    places.delete(u);
  }
  // Resolve straight steps before diagonals when several neighbours die together.
  while(holes.length){
    const rank=Math.min(...holes.map(h=>h.back));
    const direct=h=>[...places.values()].some(p=>p.back===rank+56&&p.across===h.across);
    let index=holes.findIndex(h=>h.back===rank&&direct(h));
    if(index<0)index=holes.findIndex(h=>h.back===rank);
    const [hole]=holes.splice(index,1);
    let replacement,nearest=Infinity;
    for(const [u,place] of places){
      if(place.back!==hole.back+56)continue;
      const gap=Math.abs(place.across-hole.across);
      if(gap<=52&&gap<nearest){replacement=u;nearest=gap}
    }
    if(!replacement)continue;
    const from=places.get(replacement);
    holes.push(from);
    places.set(replacement,{back:hole.back,across:hole.across,
      movingFrom:from.movingFrom??{back:from.back,across:from.across}});
  }
}

// Patrols use local coordinates so closing a gap doesn't interrupt the march.
export function patrolPlace(place,dt){
  const from=place.movingFrom;
  if(!from)return place;
  const dx=place.across-from.across,dy=place.back-from.back;
  const distance=Math.hypot(dx,dy),step=dt*175;
  if(distance<=step){delete place.movingFrom;return place}
  from.across+=dx*step/distance;from.back+=dy*step/distance;
  return from;
}

export function relativePlace(pack,u,anchor){
  const slot=pack.places.get(u),origin=pack.places.get(anchor);
  return {back:slot.back-origin.back,across:slot.across-origin.across};
}

// Veteran formations retain their discipline after a loss. The successor
// changes role before receiving the banner; HP is rescaled by applyFormationStats.
export function retainCommander(pack,veteran){
  if(pack.formation!=='rectangle'||pack.members.includes(pack.leader))return true;
  if(!pack.veteran||!pack.members.length)return false;
  fillVacancies(pack);
  const front=Math.min(...pack.members.map(u=>pack.places.get(u).back));
  const next=pack.members.filter(u=>pack.places.get(u).back===front)
    .reduce((best,u)=>u.hp>best.hp?u:best);
  next.type=veteran;
  next.fearMeter.changeRole(veteran.fearBase+(next.roundBonus??0));
  next.attackTimer=Math.min(next.attackTimer,veteran.attackInterval);
  pack.leader=next;
  pack.waiting=true;
  return true;
}

export function applyFormationStats(u,formingBlock=false){
  const block=u.pack?.formation==='rectangle';
  u.radius=u.pack?.horde?u.type.radius:u.column||u.pack?.formation==='crowd'?crowd.radius:
    block||(u.rally&&formingBlock)?rectangle.radius:u.type.radius;
  const maxHp=(u.type.hp+(u.roundBonus??0))*(u.pack||u.column?regroup.bonus:1)*(block?rectangle.hp:1);
  if(maxHp!==u.maxHp){
    u.hp=u.hp/u.maxHp*maxHp;
    u.maxHp=maxHp;
  }
}

export const hordeSpeed=pack=>1+Math.ceil(Math.max(0,pack.boost-1e-8))*.1;
export function updateHorde(pack,targets,dt){
  const range=pack.horde?420:300;
  const near=pack.line.some(u=>targets.some(t=>t.hp>0&&Math.hypot(t.x-u.x,t.y-u.y)<=range));
  if(near&&!pack.horde){
    pack.waitTime=0;
    pack.boost=5;
    pack.waiting=false;
    pack.engaged=true;
    pack.phase='horde';
  }else if(!near&&pack.horde){
    const crowd=pack.formation==='crowd';
    pack.engaged=crowd;
    pack.phase=crowd?'crowd':'march';
    pack.waiting=!crowd;
    pack.boost=0;
  }else if(near)pack.boost=Math.max(0,pack.boost-dt);
  pack.horde=near;
  if(near){
    const center={x:0,y:0};
    for(const u of pack.line){
      u.slot=null;
      center.x+=u.x/pack.line.length;center.y+=u.y/pack.line.length;
    }
    pack.center=center;
  }
  for(const u of pack.members)u.fearMeter.horde=near;
}
