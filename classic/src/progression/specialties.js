// Values come from the editable trees. The core talent of each path works with any weapon.
const marks={
  forest:['#7ee8ac','M3 3Q21 4 21 21L5 19Z M3 21 21 3M14 4 21 3 20 10'],
  hellfire:['#ff8558','M12 2Q15 9 19 8C25 24 0 26 5 11L9 14Z M12 12Q5 22 12 22T12 12Z'],
  necromancer:['#be9cfb','M7 21V17C-3 12 4 2 12 2S27 12 17 17V21Z M7 11h2m6 0h2m-7 7v3m4-3v3'],
  militia:['#ffd374','M12 2 21 6V12L12 22 3 12V6Z M8 10H16M12 6V17']
};
export const traits={};
function group(branch,list){
  const [color,path]=marks[branch];
  for(const [id,[name,description]] of Object.entries(list))traits[id]={name,description,color,path};
}
group('forest',{
  shadow:['Теневая стрела','Каждые 2 с автоматически наносит @ урона самой дальней цели в пределах 460. Лук не требуется.'],
  rebound:['Рикошет','Теневая стрела отскакивает ещё в @ соседнюю цель в пределах 175.'],
  longshot:['Дальний выстрел','Теневая стрела наносит на @ больше урона целям дальше 250 от героя.'],
  accuracy:['Снижение разброса','Уменьшает разброс стрел лука на @%.'],
  reload:['Выстрел на ходу','Уворот сокращает оставшуюся перезарядку теневой стрелы на @ с.']
});
group('hellfire',{
  burn:['Поджог','Кулаки и оружие поджигают на 3 с. Раз в секунду огонь наносит @ урона. Новый удар продлевает горение.'],
  embers:['Долгое горение','Огонь горит на @ с дольше.'],
  flare:['Взрыв углей','Смерть горящей цели наносит @ урона всем врагам в радиусе 105.'],
  scorch:['Раскалённый удар','Удары оружием и кулаками наносят на @ больше урона горящим целям.'],
  spread:['Перекидное пламя','Каждое попадание оружием или кулаками поджигает ещё @ ближайшего врага в радиусе 120.']
});
group('necromancer',{
  spirit:['Призыв духа','Убийство призывает духа на 10 с. Каждые 1,6 с он наносит @ урона ближайшему врагу в пределах 290. Лимит — один дух.'],
  host:['Свита','Увеличивает лимит духов на @. Новые души заменяют самых старых.'],
  tether:['Связь с миром','Духи остаются с героем на @ с дольше.'],
  soulStrike:['Холод могил','Каждый удар духа наносит на @ больше урона.'],
  farewell:['Последний дар','Когда дух исчезает или уступает место новому, герой восстанавливает @ здоровья.']
});
group('militia',{
  recruit:['Ополченец','Рядом с героем встаёт копейщик. Раз в 1,6 с он бьёт ближайшего врага в пределах 145 от себя на @ урона.'],
  reinforce:['Подкрепление','В строй встаёт ещё @ копейщик.'],
  drill:['Муштра','Ополченцы наносят на @ больше урона за удар.'],
  pikes:['Длинные пики','Дальность атаки ополченцев увеличивается на @.'],
  guard:['Сомкнуть щиты','Если стоять на месте 0,6 с, входящий урон снижается ещё на @% до начала движения.']
});

export function resetSpecialties(p){
  p.traits={};
  p.burning=new Map();
  p.spirits=[];
  p.guards=[];
  p.shadowWait=0;
  p.still=0;
  p.summonTime=0;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=t=>t.hp>0&&(!t.state||t.state==='combat');
function closest(targets,origin,range,exclude){
  let found;
  for(const t of targets){
    if(!live(t)||exclude?.has(t))continue;
    const d=distance(origin,t);
    if(d<=range){range=d;found=t}
  }
  return found;
}
function strike(p,from,to,damage,color,radius=0,source){
  p.skillFlashes.push({a:{x:from.x,y:from.y},b:{x:to.x,y:to.y},color,radius,life:.32});
  if(damage)to.hit(damage,Math.atan2(to.y-from.y,to.x-from.x),source);
}
function ignite(p,t){
  const flame=p.burning.get(t)??{wait:1};
  flame.ticks=3+(p.traits.embers||0);
  p.burning.set(t,flame);
}
export function weaponHit(p,t,damage,angle,targets,source){
  if(p.traits?.burn){
    if(p.burning.has(t))damage+=p.traits.scorch||0;
    ignite(p,t);
    if(p.traits.spread){
      const seen=new Set([t]);
      for(let i=0;i<p.traits.spread;i++){
        const next=closest(targets,t,120,seen);
        if(!next)break;
        seen.add(next);ignite(p,next);
      }
    }
  }
  t.hit(damage,angle,source);
}
function farewell(p){
  if(p.traits.farewell&&p.hp>0&&p.hp<p.maxHp){
    p.hp=Math.min(p.maxHp,p.hp+p.traits.farewell);
    p.showHealth();
  }
}
export function raiseSpirit(p){
  if(!p.hp||!p.traits.spirit)return;
  if(p.spirits.length>=1+(p.traits.host||0)){
    p.spirits.shift();farewell(p);
  }
  p.spirits.push({life:10+(p.traits.tether||0),wait:.35,x:p.x,y:p.y});
}
export function updateSpecialties(p,targets,dt){
  const b=p.traits;
  p.summonTime+=dt;
  p.still=p.dodge||Math.hypot(p.vx||0,p.vy||0)>1?0:p.still+dt;
  if(b.shadow){
    p.shadowWait=Math.max(0,p.shadowWait-dt);
    if(!p.shadowWait){
      let first,far=-1;
      for(const t of targets)if(live(t)){
        const d=distance(p,t);
        if(d<=460&&d>far){far=d;first=t}
      }
      if(first){
        const seen=new Set();
        let from=p,to=first;
        for(let i=0;to&&i<= (b.rebound||0);i++){
          strike(p,from,to,b.shadow+(distance(p,to)>250?b.longshot||0:0),marks.forest[0],0,'ranged');
          seen.add(to);from=to;
          if(i<b.rebound)to=closest(targets,from,175,seen);
        }
        p.shadowWait=2;
      }
    }
  }
  for(let i=p.spirits.length-1;i>=0;i--){
    const s=p.spirits[i];
    s.life-=dt;
    if(s.life<=0){p.spirits.splice(i,1);farewell(p);continue}
    const a=p.summonTime*1.7+2*Math.PI*i/p.spirits.length;
    s.x=p.x+Math.cos(a)*55;s.y=p.y-38+Math.sin(a)*22;
    s.wait-=dt;
    if(s.wait<=0){
      const enemy=closest(targets,p,290);
      if(enemy){strike(p,s,enemy,b.spirit+(b.soulStrike||0),marks.necromancer[0]);s.wait=1.6}
    }
  }
  if(b.recruit)for(let i=0;i<= (b.reinforce||0);i++){
    const side=i%2?1:-1;
    const g=p.guards[i]??={wait:0,face:side};
    g.x=p.x+side*64;g.y=p.y+12+Math.floor(i/2)*52;
    g.wait-=dt;
    if(g.wait<=0){
      const enemy=closest(targets,g,145+(b.pikes||0));
      if(enemy){
        g.face=enemy.x<g.x?-1:1;
        strike(p,g,enemy,b.recruit+(b.drill||0),marks.militia[0]);g.wait=1.6;
      }
    }
  }
}

// Resolve fire after the other attacks so a lethal hit still triggers the burst.
export function updateFire(p,targets,dt){
  if(!p.burning.size)return;
  const present=new Set(targets);
  const deaths=[];
  for(const [t,f] of p.burning){
    if(!present.has(t)){p.burning.delete(t);continue}
    f.wait-=dt;
    while(t.hp>0&&f.wait<=1e-8&&f.ticks>0){
      strike(p,t,t,p.traits.burn,marks.hellfire[0]);f.wait+=1;f.ticks--;
    }
    if(!t.hp)deaths.push(t);
    else if(!f.ticks)p.burning.delete(t);
  }
  for(const dead of deaths){
    if(!p.burning.delete(dead))continue;
    if(!p.traits.flare)continue;
    strike(p,dead,dead,0,marks.hellfire[0],105);
    for(const t of targets)if(live(t)&&distance(dead,t)<=105){
      t.hit(p.traits.flare,Math.atan2(t.y-dead.y,t.x-dead.x));
      if(!t.hp&&p.burning.has(t))deaths.push(t);
    }
  }
}
