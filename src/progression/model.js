import {paths,initialTree} from './schools.js';
import {skills,resetSkills} from './skills.js';
import {traits,raiseSpirit} from './specialties.js';
export const effects={
  ...traits,
  crit:{name:'Шанс двойного урона, %',color:'#ffb35b',path:'M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z'},
  dodge:{name:'Сокращение перезарядки уворота, %',color:'#6cf2dc',path:'M3 12 11 4M3 12l8 8M12 12l8-8M12 12l8 8'},
  fury:{name:'Урон при здоровье ниже 50%',color:'#f65d87',path:'M12 2 4 14 12 21 20 14Z M12 9v5m0 3v1'},
  pierce:{name:'Дополнительные цели стрелы',color:'#98e59d',path:'M2 12H22L16 6M22 12 16 18M6 6v12M10 6v12'},
  recruit:{name:'Дополнительный союзный лучник',color:'#82c793',path:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21v-2a8 8 0 0 1 16 0v2M19 8h4M21 6v4'},
  root:{name:'Начало пути',color:'#ffd68b',path:'M12 2 21 12 12 22 3 12Z M12 7 16 12 12 17 8 12Z'},
  damage:{name:'Урон',color:'#ff876e',path:'M5 19 19 5 21 3 20 9 9 20 M4 13 11 20 M3 21 6 18'},
  speed:{name:'Скорость движения',color:'#78ebbf',path:'M3 6 15 12 3 18 7 12Z M13 5 21 12 13 19'},
  haste:{name:'Скорость атак, %',color:'#7edbff',path:'M14 2 4 14H11L9 22 20 9H13Z'},
  health:{name:'Максимум здоровья',color:'#ff7e9a',path:'M12 21 3 12C-2 4 8 1 12 7 16 1 26 4 21 12Z M7 12H10L12 9 14 15 16 12H18'},
  armor:{name:'Снижение урона, %',color:'#acafff',path:'M12 2 21 6V11Q20 18 12 22 4 18 3 11V6Z M12 6V17 M7 10H17'},
  leech:{name:'Здоровье за убийство',color:'#d899ff',path:'M12 2Q4 12 5 16C7 24 18 24 19 16Q20 12 12 2Z M9 15Q9 18 12 18'}
};
for(const [id,[name,color]] of Object.entries(skills)){
  effects[id]={name,color,path:'M12 1 15 8 22 8 17 14 19 22 12 17 5 22 7 14 2 8 9 8Z M12 9V14 M10 12H14'};
}
export function talentDamage(hero,amount,random=Math.random){
  const bonus=hero.hp<hero.maxHp/2?hero.fury||0:0;
  return (amount+bonus)*(hero.crit&&random()*100<hero.crit?2:1);
}
export const adjacent=(tree,id)=>tree.links.filter(pair=>pair.includes(id)).map(([a,b])=>a===id?b:a);
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function validateTree(tree,branch='general'){
  const {nodes,links}=tree??{};
  if(!Array.isArray(nodes)||!integer(nodes.length,1,300)||!Array.isArray(links)||links.length>900)
    throw Error('Нужно от 1 до 300 узлов и до 900 связей.');
  const ids=new Set(),edges=new Set(),assigned=new Set();
  const clean=nodes.map(n=>{
    const {id,name,x,y,effect,value,cost}=n??{};
    if(typeof id!=='string'||!/^[a-z][a-z0-9_-]{0,39}$/.test(id)||ids.has(id)||
      typeof name!=='string'||!name.trim()||name.length>36||!integer(x,-5000,5000)||!integer(y,-5000,5000))
      throw Error('Проверьте имена и положение талантов.');
    ids.add(id);
    if(id==='root' ? effect!=='root'||value!==0||cost!==0 :
      typeof effect!=='string'||!Object.hasOwn(effects,effect)||effect==='root'||!integer(value,1,999)||!integer(cost,1,99))
      throw Error('Бонус должен быть от 1 до 999, цена — от 1 до 99.');
    const node={id,name:name.trim(),x,y,effect,value,cost};
    if(n.unlocks!==undefined){
      if(id==='root'||!Array.isArray(n.unlocks))throw Error('Выберите обычный талант для открытия ветки.');
      for(const target of n.unlocks){
        if(!paths.has(target)||target==='general'||(paths.get(target).parent??'general')!==branch||assigned.has(target))
          throw Error('Класс открывается общим талантом, подкласс — талантом своего класса. Каждую ветку можно назначить один раз.');
        assigned.add(target);
      }
      if(n.unlocks.length)node.unlocks=[...n.unlocks];
    }
    return node;
  });
  for(const edge of links){
    if(!Array.isArray(edge)||edge.length!==2||edge[0]===edge[1]||edge.some(id=>!ids.has(id)))
      throw Error('Некорректная связь.');
    const key=[...edge].sort().join(':');
    if(edges.has(key))throw Error('Повторная связь.');
    edges.add(key);
  }
  const seen=new Set(['root']);
  for(const id of seen)for(const neighbor of adjacent(tree,id))seen.add(neighbor);
  if(!ids.has('root')||seen.size!==ids.size)throw Error('Каждая ветка должна иметь путь к центру.');
  return {nodes:clean,links};
}

// Older saves contain only the general tree. Never replace an edited branch with its template.
export function validateBook(input){
  const raw=input?.nodes?{general:input}:input;
  if(!raw?.general||Object.keys(raw).some(id=>!paths.has(id)))throw Error('Проверьте список веток.');
  const book={};
  for(const [id,path] of paths){
    try{book[id]=validateTree(Object.hasOwn(raw,id)?raw[id]:initialTree(id),id)}
    catch(error){throw Error(`${path.name}: ${error.message}`)}
  }
  return book;
}
// Convert old direct subclass rewards only when loading an older file.
export function loadBook(input){
  const raw=input?.nodes?{general:input}:input;
  if(!Array.isArray(raw?.general?.nodes))return validateBook(raw);
  const data=structuredClone(raw);
  for(const node of data.general.nodes){
    if(!Array.isArray(node?.unlocks)||node.id==='root')continue;
    for(const id of [...node.unlocks]){
      const parent=paths.get(id)?.parent;
      if(!parent)continue;
      node.unlocks=node.unlocks.filter(key=>key!==id);
      if(!prerequisite(data.general,parent))assignUnlock(data.general,parent,node);
      const school=data[parent]??=initialTree(parent);
      const first=school.nodes.find(n=>n.id!=='root'&&adjacent(school,'root').includes(n.id));
      if(first&&!prerequisite(school,id))assignUnlock(school,id,first);
    }
  }
  return validateBook(data);
}
export function prerequisite(tree,id){
  return tree.nodes.find(n=>n.unlocks?.includes(id));
}
export function talentLabel(tree,node){
  const matches=tree.nodes.filter(n=>n.name===node.name);
  return matches.length>1?`${node.name} №${matches.indexOf(node)+1}`:node.name;
}
export function assignUnlock(general,target,node){
  const old=prerequisite(general,target);
  if(old){
    old.unlocks=old.unlocks.filter(id=>id!==target);
    if(!old.unlocks.length)delete old.unlocks;
  }
  if(node)(node.unlocks??=[]).push(target);
}

export function attackStats(item,hero){
  return {...item,damage:item.damage.map(n=>n+hero.damageBonus),duration:item.duration/(1+hero.haste/100)};
}

export function createProgress(input,hero,practice=false){
  const book=validateBook(input);
  const studies=new Map([...paths.keys()].map(id=>[id,new Set(['root'])]));
  let branch='general',tree=book.general,learned=studies.get(branch),schoolId;
  function unlocked(id){
    if(id==='general')return true;
    const path=paths.get(id);
    if(!path)return false;
    const source=path.parent??'general',gate=prerequisite(book[source],id);
    return !!gate&&unlocked(source)&&studies.get(source).has(gate.id);
  }
  function requirement(id){
    if(unlocked(id))return '';
    const source=paths.get(id)?.parent??'general',from=book[source],gate=prerequisite(from,id);
    if(!gate)return 'Запечатано';
    if(!unlocked(source))return requirement(source);
    return `${from.nodes.find(n=>n.id==='root').name} → ${talentLabel(from,gate)}`;
  }
  let kills=0,points=1,unlimited=practice;
  Object.assign(hero,{maxHp:100,speed:186,damageBonus:0,haste:0,armor:0,leech:0,crit:0,fury:0,dodgeBonus:0,pierce:0});
  resetSkills(hero);
  function available(id){return unlocked(branch)&&!learned.has(id)&&adjacent(tree,id).some(other=>learned.has(other))}
  function availableCount(id){
    const target=book[id],studied=studies.get(id);
    if(!target||!studied||!unlocked(id))return 0;
    return target.nodes.filter(node=>node.id!=='root'&&!studied.has(node.id)&&
      adjacent(target,node.id).some(other=>studied.has(other))&&(unlimited||points>=node.cost)).length;
  }
  function status(node){
    if(learned.has(node.id))return 'learned';
    return available(node.id)&&(unlimited||points>=node.cost)?'ready':'later';
  }
  return {
    get tree(){return tree},get learned(){return learned},get schoolId(){return schoolId},
    // The online viewer mirrors server purchases without applying bonuses a second time.
    syncStudies(data){
      points=data.points;
      kills=5-data.untilPoint;
      for(const path of data.branches){
        const known=studies.get(path.id);
        known.clear();known.add('root');
        for(const node of path.nodes)if(node.state==='learned')known.add(node.id);
      }
    },
    practice,available,availableCount,status,unlocked,requirement,
    populated(id){return book[id]?.nodes.length>1},
    studied(id){return studies.get(id)?.size>1},
    visit(id,preview=false){
      if(!unlocked(id)&&!(practice&&preview&&paths.has(id)))return false;
      branch=id;tree=book[id];learned=studies.get(id);
      return true;
    },
    setUnlimited(enabled){unlimited=practice||enabled},
    get points(){return unlimited?Infinity:points},
    get untilPoint(){return 5-kills%5},
    kill(){
      if(++kills%5===0)points++;
      raiseSpirit(hero);
      if(hero.hp>0&&hero.hp<hero.maxHp&&hero.leech){
        hero.hp=Math.min(hero.maxHp,hero.hp+hero.leech);hero.showHealth();
      }
    },
    learn(id){
      const node=tree.nodes.find(n=>n.id===id);
      if(!node||status(node)!=='ready'||!hero.hp)return false;
      if(!unlimited)points-=node.cost;
      learned.add(id);
      if(branch!=='general')schoolId=paths.get(branch).parent??branch;
      const {effect,value}=node;
      if(effect==='health'){
        hero.hp+=value;hero.maxHp+=value;hero.showHealth();
      }else if(effect==='damage')hero.damageBonus+=value;
      else if(effect==='armor')hero.armor=Math.min(80,hero.armor+value);
      else if(effect==='haste')hero.haste=Math.min(300,hero.haste+value);
      else if(effect==='speed')hero.speed=Math.min(600,hero.speed+value);
      else if(effect==='leech')hero.leech+=value;
      else if(effect==='crit')hero.crit=Math.min(100,hero.crit+value);
      else if(effect==='dodge')hero.dodgeBonus=Math.min(70,hero.dodgeBonus+value);
      else if(effect==='fury')hero.fury+=value;
      else if(effect==='pierce')hero.pierce+=value;
      else if(effect==='recruit')hero.archerCount=Math.min(3,(hero.archerCount||0)+value);
      else if(Object.hasOwn(traits,effect)){
        hero.traits[effect]=(hero.traits[effect]||0)+value;
      }
      else if(Object.hasOwn(skills,effect)){
        const previous=hero.skills.get(effect);
        hero.skills.set(effect,{power:(previous?.power??0)+value,wait:previous?.wait??0});
      }
      return true;
    }
  };
}
