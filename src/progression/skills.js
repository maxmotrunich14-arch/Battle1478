import {resetSpecialties,updateSpecialties,updateFire} from './specialties.js';
// The value of an automatic talent is its damage (or health restored).
export const skills={
  inferno:['Огненный круг','#ff7446',5,360,'Удар по всем в радиусе 115 вокруг ближайшего врага.'],
  eclipse:['Затмение','#c27dff',4,330,'Бьёт врага с наибольшим запасом здоровья. Ниже половины здоровья героя урон удваивается.'],
  dawn:['Рассвет','#ffdc78',6,330,'В бою восстанавливает здоровье героя. Срабатывает только при ранении.'],
  curse:['Последний звон','#ff7994',5,290,'Поражает всех врагов, у которых осталось не больше половины здоровья.'],
  souls:['Жатва душ','#94d8ed',5,300,'Поражает до трёх ближайших врагов и лечит на 1 за каждое попадание.'],
  ambush:['Засада','#ff9763',3,165,'Поражает ближайшего врага. После уворота сразу готова снова.'],
  bastion:['Стена щитов','#9dcbff',6,170,'Бьёт всех рядом и на 2 с вдвое уменьшает входящий урон.'],
  ranks:['Копейный строй','#ffcb83',4,245,'Пронзает строй в направлении ближайшего врага. Ширина полосы — 90.'],
  volley:['Чёрный залп','#7de5ac',4,500,'Одновременно поражает до четырёх ближайших врагов.'],
  hunt:['Зов стаи','#e9ab69',4,310,'Три удара по слабейшей цели. После её гибели стая ищет следующую.'],
  comet:['Блуждающая звезда','#b4f6ff',4,420,'Бьёт дальнюю цель и до трёх раз перескакивает на соседей в радиусе 145.']
};
export function skillDescription(id,value){
  const [, ,delay,range,text]=skills[id];
  return `${id==='dawn'?'Лечение':'Урон'}: ${value}. Раз в ${delay} с. Дальность: ${range}. ${text}`;
}
export function resetSkills(hero){
  resetSpecialties(hero);
  hero.skills=new Map();
  hero.archerCount=0;
  hero.skillFlashes=[];
  hero.shieldTime=0;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=({x,y})=>({x,y});

export function updateSkills(hero,targets,dt){
  if(!hero.hp||!hero.skills||dt<=0)return;
  hero.shieldTime=Math.max(0,hero.shieldTime-dt);
  hero.skillFlashes=hero.skillFlashes.filter(f=>(f.life-=dt)>0);
  updateSpecialties(hero,targets,dt);
  for(const [id,skill] of hero.skills){
    skill.wait=Math.max(0,skill.wait-dt);
    if(skill.wait>1e-8)continue;
    const [,color,delay,range]=skills[id];
    const nearby=targets.filter(t=>t.hp>0&&(!t.state||t.state==='combat')&&dist(hero,t)<=range)
      .sort((a,b)=>dist(hero,a)-dist(hero,b));
    if(!nearby.length)continue;
    const first=nearby[0],power=skill.power;
    const flash=(a,b,radius=0)=>hero.skillFlashes.push({a:point(a),b:point(b),radius,color,life:.32});
    const hit=(t,damage=power,from=hero)=>{
      flash(from,t);
      t.hit(damage,Math.atan2(t.y-from.y,t.x-from.x),id==='volley'||id==='comet'?'ranged':undefined);
    };
    const heal=n=>{
      hero.hp=Math.min(hero.maxHp,hero.hp+n);
      hero.showHealth();
    };
    switch(id){
      case 'inferno':
        flash(first,first,115);
        for(const t of targets)if(t.hp>0&&(!t.state||t.state==='combat')&&dist(first,t)<=115)hit(t,power,first);
        break;
      case 'eclipse':
        hit(nearby.reduce((a,b)=>a.hp>=b.hp?a:b),hero.hp<hero.maxHp/2?power*2:power);break;
      case 'dawn':
        if(hero.hp>=hero.maxHp)continue;
        heal(power);flash(hero,hero,65);break;
      case 'curse':{
        const wounded=nearby.filter(t=>Number.isFinite(t.maxHp)&&t.hp<=t.maxHp/2);
        if(!wounded.length)continue;
        for(const t of wounded)hit(t);
        break;
      }
      case 'souls':
        for(const t of nearby.slice(0,3))hit(t);
        heal(Math.min(3,nearby.length));break;
      case 'ambush':hit(first);break;
      case 'bastion':
        hero.shieldTime=2;flash(hero,hero,range);
        for(const t of nearby)hit(t);
        break;
      case 'ranks':{
        const angle=Math.atan2(first.y-hero.y,first.x-hero.x);
        const x=Math.cos(angle),y=Math.sin(angle);
        for(const t of nearby){
          const dx=t.x-hero.x,dy=t.y-hero.y;
          if(dx*x+dy*y>=0&&Math.abs(dx*y-dy*x)<=45)hit(t);
        }
        break;
      }
      case 'volley':for(const t of nearby.slice(0,4))hit(t);break;
      case 'hunt':
        nearby.sort((a,b)=>a.hp-b.hp);
        for(let i=0;i<3;i++){
          const prey=nearby.find(t=>t.hp>0);
          if(!prey)break;
          hit(prey);
        }
        break;
      case 'comet':{
        let from=hero,next=nearby.pop();
        for(let i=0;i<4&&next;i++){
          hit(next,power,from);from=next;
          nearby.sort((a,b)=>dist(from,b)-dist(from,a));
          next=nearby.pop();
          if(next&&dist(from,next)>145)break;
        }
        break;
      }
    }
    skill.wait=delay;
  }
  updateFire(hero,targets,dt);
}

export function drawSkills(c,hero){
  if(!hero.skills)return;
  c.save();
  if(hero.traits.guard&&hero.still>=.6){
    c.strokeStyle='#ffd374aa';c.lineWidth=3;
    c.beginPath();c.ellipse(hero.x,hero.y+25,51,20,0,0,2*Math.PI);c.stroke();
  }
  for(const t of hero.burning.keys()){
    for(let i=-1;i<=1;i++){
      const h=13+Math.round(Math.sin(hero.summonTime*16+i*4)*6);
      c.fillStyle='#ff5226';c.fillRect(t.x+i*7-4,t.y-47-h,8,h);
      c.fillStyle='#ffdc6b';c.fillRect(t.x+i*7-2,t.y-47-h*.6,4,h*.6);
    }
  }
  for(const s of hero.spirits){
    c.save();c.translate(s.x,s.y);c.globalAlpha=Math.min(.93,s.life);
    c.fillStyle='#783cbf';c.fillRect(-12,-8,24,20);c.fillRect(-7,10,14,7);
    c.fillStyle='#c3f8ff';c.fillRect(-9,-10,18,14);c.fillRect(-6,2,12,6);
    c.fillStyle='#311449';c.fillRect(-7,-4,5,5);c.fillRect(2,-4,5,5);
    c.restore();
  }
  for(const g of hero.guards){
    c.save();c.translate(g.x,g.y);c.scale(g.face,1);
    c.fillStyle='#090e20';c.fillRect(-15,-19,30,40);c.fillRect(-11,-26,22,8);
    c.fillStyle='#92b0ca';c.fillRect(-12,-18,24,8);c.fillRect(-8,-23,16,6);
    c.fillStyle='#f7e49d';c.fillRect(-4,-7,5,5);c.fillRect(5,-7,5,5);
    c.fillStyle='#853131';c.fillRect(-12,1,24,16);
    c.fillStyle='#ffd374';c.fillRect(-11,5,12,3);c.fillRect(-7,2,4,13);
    c.translate(15,4);c.rotate(.25+Math.max(0,g.wait-1.28)*4);
    c.fillStyle='#ae7147';c.fillRect(-2,-30,4,49);
    c.fillStyle='#e2f7ff';c.fillRect(-4,-35,8,9);c.fillRect(-2,-41,4,7);
    c.restore();
  }
  if(hero.shieldTime>0){
    c.strokeStyle=skills.bastion[1];c.lineWidth=3;
    c.beginPath();c.arc(hero.x,hero.y,54,0,2*Math.PI);c.stroke();
  }
  for(const {a,b,radius,color,life} of hero.skillFlashes){
    c.strokeStyle=color;c.globalAlpha=life/.32;c.lineWidth=3;
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    c.beginPath();c.arc(b.x,b.y,(radius||25)*(1-life*2),0,2*Math.PI);c.stroke();
  }
  c.restore();
}
