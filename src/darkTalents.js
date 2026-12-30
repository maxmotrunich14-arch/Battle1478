import {arena} from './arena.js';
import {walls,clearRange,altarHalf} from './cover.js';
import {items} from './weapons/catalog.js';
import {projectileSpeed} from './weapons/projectileRuntime.js';
import {heroSchools,heroSchoolNames,heroTiers,allTalents,talentById,findTalent,talentTier,tierTalents} from './heroTree.js';

export const schools=heroSchools;
export const schoolNames=heroSchoolNames;
export {allTalents,heroTiers,talentById,findTalent,talentTier,tierTalents};
// Прежний экспорт: таланты первого уровня лучника.
export const talents=heroTiers.archer[0];

export function hasTalent(p,id){
  return p.talents?.includes(id)===true;
}
// Параметры механики первого изученного таланта с указанным типом эффекта.
export function effectOf(p,type){
  for(const id of p.talents??[]){
    const effect=talentById(id)?.effect;
    if(effect?.type===type)return effect;
  }
  return null;
}
export function talentEffect(p,id){
  return hasTalent(p,id)?talentById(id)?.effect??null:null;
}
export function tierLearned(p,branch,tier){
  return tierTalents(branch,tier,p.arenaMode).some(t=>hasTalent(p,t.id));
}
export function canLearn(p,branch,id){
  const talent=findTalent(branch,id);
  if(!talent||!heroSchools.includes(branch))return false;
  if(!tierTalents(branch,talent.tier,p.arenaMode).some(t=>t.id===id))return false;
  if(p.branch&&p.branch!==branch)return false;
  if(hasTalent(p,id))return false;
  if(!p.infiniteTalents&&(p.xp??0)<(talent.cost??1))return false;
  if(talent.tier>0&&!tierLearned(p,branch,talent.tier-1))return false;
  return true;
}
export function learnable(p){
  return heroSchools.some(branch=>allTalents.some(t=>t.branch===branch&&canLearn(p,branch,t.id)));
}
export function learn(p,branch,id){
  if(!heroSchools.includes(branch))return false;
  if(id==null){
    if(p.branch&&p.branch!==branch)return false;
    p.branch=branch;
    return true;
  }
  if(!canLearn(p,branch,id))return false;
  const talent=findTalent(branch,id);
  p.branch=branch;
  p.talents??=[];
  p.talents.push(id);
  if(!p.infiniteTalents)p.xp-=(talent.cost??1);
  p.level=Math.max(p.level||0,talent.tier+1);
  if(talent.effect?.type==='maxHp'){
    p.maxHp=(p.maxHp??20)+talent.effect.amount;
    if(p.hp>0)p.hp=Math.min(p.maxHp,p.hp+talent.effect.amount);
  }
  return true;
}

export const veilCooldown=talentById('veil').effect.cooldown;
export const bowSpeed=charge=>projectileSpeed(items.bow.attack.projectile.speed,charge);
export function intercept(from,target,speed){
  const x=target.x-from.x,y=target.y-from.y,vx=target.vx||0,vy=target.vy||0;
  const a=vx*vx+vy*vy-speed*speed,b=2*(x*vx+y*vy),c=x*x+y*y;
  const disc=b*b-4*a*c;
  if(disc<0||speed<=0)return null;
  const t=Math.abs(a)<1e-8?(b<0?-c/b:Infinity):
    Math.min(...[(-b-Math.sqrt(disc))/(2*a),(-b+Math.sqrt(disc))/(2*a)].filter(t=>t>=0));
  if(!Number.isFinite(t))return null;
  return {x:target.x+vx*t,y:target.y+vy*t,t};
}

// Пассивные модификаторы урона и натяжения.
export const drawFactor=p=>effectOf(p,'drawSpeed')?.factor??1;
export const bowDamageBonus=p=>effectOf(p,'flatDamage')?.bow??0;
export const extraPierce=p=>effectOf(p,'pierce')?.extra??0;
export function outgoingMultiplier(attacker,target,now){
  let mult=1;
  const hex=effectOf(attacker,'hex');
  if(hex&&target.hexUntil>now)mult*=1+hex.bonus;
  const pact=talentEffect(attacker,'pact');
  if(pact?.damage)mult*=1+pact.damage;
  return mult;
}
export function incomingMultiplier(target){
  const shell=effectOf(target,'resist');
  return shell?1-shell.percent/100:1;
}
export function echoMultiplier(attacker){
  const echo=effectOf(attacker,'echo');
  if(!echo)return 1;
  attacker.echoCount=(attacker.echoCount||0)+1;
  return attacker.echoCount%Math.max(1,echo.every)===0?2:1;
}
// Пометка цели и лечение после успешного попадания.
export function afterHit(attacker,target,now){
  const hex=effectOf(attacker,'hex');
  if(hex)target.hexUntil=now+hex.duration;
  const leech=effectOf(attacker,'leech');
  if(leech&&attacker.hp>0&&attacker.hp<attacker.maxHp&&now>=(attacker.leechReady||0)){
    attacker.hp=Math.min(attacker.maxHp,attacker.hp+leech.heal);
    attacker.leechReady=now+leech.cooldown;
  }
}

const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
export function revealNearby(p,targets,now){
  if(!p.hiddenUntil)return;
  const radius=effectOf(p,'veil')?.reveal??360;
  if(now>=p.hiddenUntil||!p.hp||targets.some(t=>t!==p&&t.hp&&distance(p,t)<=radius))p.hiddenUntil=0;
}

// Активный талант лучника «Мой отряд рядом».
export function bowPositions(target,targets,count=3,radius=600){
  const free=[];
  for(let i=0;i<120;i++){
    const a=i*Math.PI/60;
    const p={x:target.x+radius*Math.cos(a),y:target.y+radius*Math.sin(a)};
    if(Math.hypot(p.x,p.y)>arena.radius-52||Math.max(Math.abs(p.x),Math.abs(p.y))<altarHalf+52||
       walls.some(w=>distance(p,w)<78)||targets.some(t=>t.hp&&distance(p,t)<78))continue;
    const angle=Math.atan2(target.y-p.y,target.x-p.x);
    if(clearRange(p,angle,radius)<radius-.001)continue;
    if(targets.some(t=>{
      if(!t.hp||t===target)return false;
      const dx=t.x-p.x,dy=t.y-p.y,along=dx*Math.cos(angle)+dy*Math.sin(angle);
      return along>0&&along<radius&&Math.abs(dx*Math.sin(angle)-dy*Math.cos(angle))<45;
    }))continue;
    free.push({...p,angle});
  }
  const chosen=[];
  while(chosen.length<count&&free.length){
    const gap=p=>Math.min(...chosen.map(q=>distance(p,q)));
    if(chosen.length)free.sort((a,b)=>gap(b)-gap(a));
    const point=free.shift();
    if(gap(point)<100)return [];
    chosen.push(point);
  }
  return chosen.length===count?chosen:[];
}
export function summon(room,owner,targets,now){
  const effect=effectOf(owner,'squad');
  if(!effect||!owner.hp||now<owner.squadReady)return false;
  const target=targets.filter(t=>t!==owner&&t.hp&&!t.hiddenUntil).sort((a,b)=>distance(a,owner)-distance(b,owner))[0];
  if(!target)return false;
  const points=bowPositions(target,targets,effect.count,effect.radius);
  if(!points.length)return false;
  owner.squadReady=now+effect.cooldown;
  points.forEach((p,i)=>room.bows.push({...p,owner:owner.id,target:target.id,start:now+i*effect.interval}));
  return true;
}
export function stepBows(room,targets,now){
  room.bows=room.bows.filter(b=>{
    const owner=targets.find(p=>p.id===b.owner),target=targets.find(p=>p.id===b.target);
    if(!owner?.hp)return false;
    const visibleTarget=target?.hp&&!target.hiddenUntil;
    // Track the target while drawing, then lead its current velocity on release.
    if(visibleTarget)b.angle=Math.atan2(target.y-b.y,target.x-b.x);
    b.charge=Math.max(0,(now-b.start)/(items.bow.duration*1000));
    if(b.charge<1)return true;
    if(visibleTarget){
      const lead=intercept(b,target,bowSpeed(1));
      if(lead)b.angle=Math.atan2(lead.y-b.y,lead.x-b.x);
    }
    room.arrows.push({owner:b.owner,x:b.x,y:b.y,angle:b.angle,charge:1,damage:items.bow.damage[1],
      speed:bowSpeed(1),left:clearRange(b,b.angle,items.bow.reach),pierce:1,hit:[]});
    return false;
  });
}

// Пассивный талант лучника «Теневая стрела»: автоматический выстрел по дальней цели.
export function shadowStrike(room,p,targets,now){
  const effect=effectOf(p,'shadow');
  if(!effect||!p.hp||now<(p.shadowReady||0))return false;
  const target=targets.filter(t=>t!==p&&t.hp>0&&!t.hiddenUntil&&distance(p,t)<=effect.range)
    .sort((a,b)=>distance(p,b)-distance(p,a))[0];
  if(!target)return false;
  const angle=Math.atan2(target.y-p.y,target.x-p.x);
  const left=Math.min(effect.range,clearRange(p,angle,effect.range));
  if(left<20)return false;
  p.shadowReady=now+effect.interval;
  room.arrows.push({owner:p.id,x:p.x,y:p.y,angle,charge:1,damage:effect.damage,speed:effect.speed??900,left,pierce:1,hit:[]});
  return true;
}

// Активный талант лучника «Залп теней» (T): веер стрел в сторону прицела.
export function volley(room,p,angle,now){
  const effect=effectOf(p,'volley');
  if(!effect||!p.hp||p.dodge||now<(p.volleyReady||0)||!Number.isFinite(angle))return false;
  p.volleyReady=now+effect.cooldown;
  const count=Math.max(1,effect.arrows);
  const damage=items.bow.damage[1]*effect.damageFactor+bowDamageBonus(p);
  const speed=bowSpeed(1),pierce=1+extraPierce(p);
  for(let i=0;i<count;i++){
    const a=angle+(count===1?0:(i/(count-1)-.5)*effect.spread);
    room.arrows.push({owner:p.id,x:p.x,y:p.y,angle:a,charge:1,damage,speed,
      left:clearRange(p,a,items.bow.reach),pierce,hit:[]});
  }
  return true;
}

// Активный талант мага «Шар тьмы» (T): медленный пробивающий снаряд.
export function orb(room,p,angle,now){
  const effect=effectOf(p,'orb');
  if(!effect||!p.hp||now<(p.orbReady||0)||!Number.isFinite(angle))return false;
  p.orbReady=now+effect.cooldown;
  room.arrows.push({owner:p.id,x:p.x,y:p.y,angle,charge:1,damage:effect.damage,speed:effect.speed,
    left:clearRange(p,angle,items.bow.reach),pierce:effect.pierce,hit:[],dark:true});
  return true;
}

// Активный талант мага «Щит тьмы» (R): поглощает следующий удар.
export function ward(p,now){
  const effect=effectOf(p,'ward');
  if(!effect||!p.hp||now<(p.wardReady||0))return false;
  p.wardUntil=now+(effect.duration??4000);
  p.wardReady=now+effect.cooldown;
  return true;
}

// Активный талант мага «Тёмная нова» (V): урон всем врагам вокруг героя.
export function nova(room,p,targets,now){
  const effect=effectOf(p,'nova');
  if(!effect||!p.hp||now<(p.novaReady||0))return null;
  p.novaReady=now+effect.cooldown;
  (room.novas??=[]).push({x:p.x,y:p.y,start:now});
  return {damage:effect.damage,
    victims:targets.filter(t=>t!==p&&t.hp>0&&!t.hiddenUntil&&distance(p,t)<=effect.radius)};
}
