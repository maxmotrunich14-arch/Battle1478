import {cleanTags} from '../weapons/tags.js';
export const skeletonDamage=base=>base*2;
// Параметры бойцов до бонусов строя. Оружие героя хранится отдельно.
export const weapons={
  blade:{name:'Костяной клинок',tags:['melee','physical'],damage:5,reach:10,attackInterval:1.2},
  sword:{name:'Меч ветерана',tags:['melee','physical'],damage:5,reach:10,attackInterval:1.2},
  spear:{name:'Короткое копьё',tags:['melee','physical'],damage:6,reach:55,attackInterval:1.6},
  standard:{name:'Знамя',tags:['melee','physical'],damage:4,reach:8,attackInterval:1.5},
  bow:{name:'Тёмный лук',tags:['ranged','physical','dark','projectile'],damage:3,maxDamage:6,reach:620,attackInterval:2,arrowSpeed:740,misfire:1},
  longbow:{name:'Длинный лук',tags:['ranged','physical','projectile'],damage:5,maxDamage:8,reach:850,attackInterval:2.8,arrowSpeed:900,misfire:2}
};
export const roles={
  infantry:'Рядовой',brave:'Храбрец',veteran:'Ветеран',
  conscript:'Завербованный',agitator:'Агитатор',archer:'Тёмный лучник'
};
export const choices=id=>id==='brave'?['sword']:id==='archer'?['bow','longbow']:
  id==='agitator'?['standard','blade','sword','spear']:['blade','sword','spear'];
const soldier={hp:5,speed:79.5,fearBase:10,weapon:'blade',...weapons.blade};
const recruit={...soldier,hp:4,speed:63.6,fearBase:14,damage:4,reach:8,attackInterval:1.5};
const defaults={
  infantry:soldier,
  brave:{...soldier,hp:10,fearBase:14,weapon:'sword',...weapons.sword,damage:weapons.blade.damage+3},
  veteran:{...soldier,fearBase:18,weapon:'sword',...weapons.sword},
  conscript:recruit,
  agitator:{...recruit,fearBase:18,weapon:'standard',...weapons.standard},
  archer:{hp:20,speed:230,fearBase:10,weapon:'bow',...weapons.bow}
};
// Подпись, минимум, максимум, шаг.
export const fields={
  hp:['Здоровье',2,999,1],speed:['Скорость',10,500,.1],fearBase:['Порог страха (±2)',3,100,1],
  damage:['Урон',1,999,1],maxDamage:['Макс. урон',1,999,1],
  attackInterval:['Интервал, с',.2,15,.05],reach:['Дальность',1,150,1],
  arrowSpeed:['Скорость стрелы',50,3000,1],misfire:['Осечка, %',0,100,1]
};
export function fieldsFor(id){
  if(id==='archer')return {...fields,damage:['Мин. урон',1,999,1],reach:['Дальность',50,2400,1]};
  const {maxDamage,arrowSpeed,misfire,...melee}=fields;
  return melee;
}
export function profiles(saved){
  const result={preview:saved?.preview===true};
  for(const id of Object.keys(roles)){
    const src=saved?.[id],base=defaults[id];
    const weapon=choices(id).includes(src?.weapon)?src.weapon:base.weapon;
    const migrated=src?.weapon!=null&&!choices(id).includes(src.weapon);
    const fallback=weapon===base.weapon?base:{...base,...weapons[weapon]};
    const unit=result[id]={weapon};
    for(const [key,[,min,max,step]] of Object.entries(fieldsFor(id))){
      const value=migrated?undefined:src?.[key];
      unit[key]=Number.isFinite(value)&&value>=min&&value<=max&&
        Math.abs(value/step-Math.round(value/step))<1e-6?value:fallback[key];
    }
    if(id==='archer')unit.maxDamage=Math.max(unit.damage,unit.maxDamage);
  }
  return result;
}

const key='arena-units-v1';
export function loadSettings(){
  if(import.meta.env?.MODE==='player')return {};
  try{return JSON.parse(localStorage.getItem(key))??{}}catch{return {}}
}
export function loadProfiles(){
  return profiles(loadSettings());
}
export function saveProfiles(draft,balance=loadSettings().balance){
  localStorage.setItem(key,JSON.stringify({...profiles(draft),balance}));
}

// Stable references: the AI uses role identity when recruiting and promoting.
const base={level:1,radius:38,fightRange:300,retreatSpeed:125,healInterval:1,
  formation:'swarm',emblem:'skull'};
export const units={
  infantry:{...base},brave:{...base,level:2,brave:true},veteran:{...base,level:2,veteran:true},
  conscript:{...base,reformed:true,fightRange:240},
  agitator:{...base,reformed:true,fightRange:240,level:2,agitator:true},archer:{}
};
export function configureUnits(data=loadProfiles(),balance=loadSettings().balance){
  for(const [id,type] of Object.entries(units)){
    Object.assign(type,data[id]);
    type.weaponTags=cleanTags(balance?.['unit-'+type.weapon]?.tags,weapons[type.weapon].tags);
    if(id!=='archer')type.fightSpeed=type.speed*48/79.5;
  }
  return data.preview;
}
configureUnits(profiles());
