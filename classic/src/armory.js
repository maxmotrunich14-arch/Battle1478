import {items,maxRank} from './weapons/catalog.js';
import {cleanTags} from './weapons/tags.js';
import {weapons,roles,loadSettings,loadProfiles,saveProfiles} from './units/catalog.js';

// Separate namespaces: the short spear and the hero's spear have different rules.
const heroDefaults=structuredClone(items);
const unitDefaults=structuredClone(weapons);
export const heroIds=Object.keys(items);
export const unitIds=Object.keys(weapons).map(id=>'unit-'+id);
export const keys=[...heroIds,...unitIds];
export const isUnit=id=>id.startsWith('unit-');
export const baseId=id=>isUnit(id)?id.slice(5):id;
export const rankLimit=id=>items[id]?.price?maxRank:1;
export const fieldSpecs={
  low:['Мин. урон',1,999,1],high:['Макс. урон',1,999,1],duration:['Интервал, с',.1,15,.01],
  reach:['Дальность',1,2400,1],width:['Полуширина',1,400,1],radius:['Радиус',1,200,1],
  angle:['Сектор, °',1,360,.01],speed:['Скорость стрелы',50,3000,1],
  pierce:['Число целей',1,100,1],misfire:['Осечка, %',0,100,.01],
  heal:['Лечение за цель',1,100,1],limit:['Лимит лечения',1,500,1]
};
export function specs(id,key){
  if(isUnit(id)){
    if(key==='duration')return ['Интервал, с',.2,15,.05];
    if(key==='reach')return unitDefaults[baseId(id)].arrowSpeed?['Дальность',50,2400,1]:['Дальность от края',1,150,1];
    if(key==='misfire')return ['Осечка, %',0,100,1];
    if(key==='low'&&!unitDefaults[baseId(id)].arrowSpeed)return ['Урон',1,999,1];
  }
  if(id==='fist'&&key==='reach')return ['Дальность',20,400,1];
  return fieldSpecs[key];
}
export function defaultsFor(id){
  if(isUnit(id)){
    const w=unitDefaults[baseId(id)];
    return {tags:[...w.tags],low:w.damage,duration:w.attackInterval,reach:w.reach,
      ...(w.arrowSpeed?{high:w.maxDamage,speed:w.arrowSpeed,misfire:w.misfire}:{})};
  }
  const w=heroDefaults[id],a=w.attack,p=a?.projectile,h=a?.effects?.find(e=>e.type==='heal');
  const fields={tags:[...(w.tags??[])],low:w.damage[0],high:w.damage[1],duration:w.duration,reach:w.reach};
  if(w.radius)fields.radius=w.radius;
  if(a?.width)fields.width=a.width;
  if(a?.halfAngle)fields.angle=+(a.halfAngle*360/Math.PI).toFixed(2);
  if(p)Object.assign(fields,{speed:p.speed??700,pierce:p.pierce??1,misfire:(p.misfireChance??0)*100});
  if(h)Object.assign(fields,{heal:h.perTarget,limit:h.maxTotal});
  return fields;
}
export function settingsFor(id,balance=loadSettings().balance){
  const values=defaultsFor(id);
  for(const key of Object.keys(values)){
    if(key==='tags'){values.tags=cleanTags(balance?.[id]?.tags,values.tags);continue}
    const value=balance?.[id]?.[key],[,min,max,step]=specs(id,key);
    if(Number.isFinite(value)&&value>=min&&value<=max&&Math.abs(value/step-Math.round(value/step))<1e-6)values[key]=value;
  }
  if(values.high<values.low)values.high=values.low;
  return values;
}
export function unitPreset(id,values=settingsFor('unit-'+id)){
  return {name:unitDefaults[id].name,tags:values.tags,damage:values.low,attackInterval:values.duration,reach:values.reach,
    ...(values.speed?{maxDamage:values.high,arrowSpeed:values.speed,misfire:values.misfire}:{})};
}
export function saveWeapon(id,values){
  if(!keys.includes(id))throw Error('Неизвестное оружие');
  const previous=settingsFor(id);
  const balance={...loadSettings().balance,[id]:{...previous,...values}};
  const clean=settingsFor(id,balance);
  const data=loadProfiles();
  if(isUnit(id)&&Object.keys(clean).some(key=>key!=='tags'&&clean[key]!==previous[key])){
    const weapon=baseId(id);
    for(const role of Object.keys(roles))if(data[role].weapon===weapon){
      Object.assign(data[role],unitPreset(weapon,clean));
      if(role==='brave'&&weapon==='sword')data[role].damage+=3;
    }
  }
  balance[id]=clean;
  saveProfiles(data,balance);
}
export function heroItem(id,v){
  const w=structuredClone(heroDefaults[id]),a=w.attack;
  w.tags=v.tags;
  w.damage=[v.low,v.high];w.duration=v.duration;w.reach=v.reach;
  if(v.radius)w.radius=v.radius;
  if(v.width)a.width=v.width;
  if(v.angle&&v.angle!==defaultsFor(id).angle)a.halfAngle=v.angle*Math.PI/360;
  if(a?.projectile)Object.assign(a.projectile,{speed:v.speed,pierce:v.pierce,misfireChance:v.misfire/100});
  if(v.heal)Object.assign(a.effects.find(e=>e.type==='heal'),{perTarget:v.heal,maxTotal:v.limit});
  if(id==='bow')w.description=`После натяжения стрела пробивает цели по линии. Максимум целей: ${v.pierce}. Шанс осечки: ${v.misfire}%.`;
  if(id==='grimoire')w.description=`Волна вокруг героя. Лечение за цель: ${v.heal} HP, максимум ${v.limit} HP.`;
  return w;
}
export function configureWeapons(){
  const balance=loadSettings().balance??{};
  for(const id of heroIds)Object.assign(items[id],heroItem(id,settingsFor(id,balance)));
}
export function practiceItem(id,rank=1,balance=loadSettings().balance){
  if(!isUnit(id)){
    const item=heroItem(id,settingsFor(id,balance));
    const level=Math.max(1,Math.min(rankLimit(id),rank));
    return {...item,id,rank:level,damage:item.damage.map(n=>n+level-1)};
  }
  const key=baseId(id),w=unitPreset(key,settingsFor(id,balance)),bow=!!w.arrowSpeed;
  // Training contact distance: hero radius (30) plus the dummy's clearance (14).
  return {id,rank:1,name:w.name,tags:w.tags,color:bow?'#81e3ac':'#efd3a2',damage:[w.damage,w.maxDamage??w.damage],
    duration:w.attackInterval,reach:bow?w.reach:w.reach+44,
    description:bow?'Одна стрела поражает первую цель.':'Один удар по ближайшей цели перед героем. Дальность бойца отсчитывается от края тела.',
    attack:bow?{mode:'projectile',visual:'bow',projectile:{visual:'arrow',speed:w.arrowSpeed,pierce:1,misfireChance:w.misfire/100}}:
      {mode:'melee',shape:'line',width:16,single:true,visual:key==='spear'?'spear':'handheld'}};
}
