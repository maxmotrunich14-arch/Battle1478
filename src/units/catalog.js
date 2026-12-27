import {cleanTags} from '../weapons/tags.js';
// Параметры бойцов. Оружие героя хранится отдельно.
export const weapons={
  bow:{name:'Тёмный лук',tags:['ranged','physical','projectile'],damage:3,maxDamage:6,reach:620,attackInterval:2,arrowSpeed:740,misfire:1},
  longbow:{name:'Длинный лук',tags:['ranged','physical','projectile'],damage:5,maxDamage:8,reach:850,attackInterval:2.8,arrowSpeed:900,misfire:2}
};
export const roles={archer:'Тёмный лучник'};
export const choices=id=>id==='archer'?['bow','longbow']:[];
const defaults={
  archer:{hp:20,speed:230,fearBase:10,weapon:'bow',...weapons.bow}
};
// Подпись, минимум, максимум, шаг.
export const fields={
  hp:['Здоровье',2,999,1],speed:['Скорость',10,500,.1],fearBase:['Порог страха (±2)',3,100,1],
  damage:['Урон',1,999,1],maxDamage:['Макс. урон',1,999,1],
  attackInterval:['Интервал, с',.2,15,.05],reach:['Дальность',1,150,1],
  arrowSpeed:['Скорость стрелы',50,3000,1],misfire:['Осечка, %',0,100,.01]
};
export function fieldsFor(id){
  if(id==='archer')return {...fields,damage:['Мин. урон',1,999,1],reach:['Дальность',50,2400,1]};
  return fields;
}
export function profiles(saved){
  const result={};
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

// Stable references: the AI and editor share one settings object.
export const units={archer:{}};
export function configureUnits(data=loadProfiles(),balance=loadSettings().balance){
  for(const [id,type] of Object.entries(units)){
    Object.assign(type,data[id]);
    type.weaponTags=cleanTags(balance?.['unit-'+type.weapon]?.tags,weapons[type.weapon].tags);
  }
  return data;
}
configureUnits(profiles());
