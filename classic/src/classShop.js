import {weaponStats} from './weapons/catalog.js';

const gear={
  stick:{base:'stake',name:'Палка',path:'blade',cost:2,damage:[2,4],duration:.44,reach:115,
    description:'Короткий взмах по дуге.',attack:{mode:'melee',visual:'stick',shape:'cone',halfAngle:.82}},
  stringStick:{base:'poorBow',name:'Палка с тетивой',path:'arrow',cost:4,damage:[3,5],duration:1.15,reach:560},
  sharpSpear:{base:'stake',name:'Заточенное копьё',path:'blade',cost:4,damage:[3,5],duration:.49,reach:184},
  rustySword:{base:'rustySword',name:'Ржавый меч',path:'blade',cost:7,damage:[5,7],duration:.42,reach:150},
  shortBow:{base:'bow',name:'Малый деревянный лук',path:'arrow',cost:7,damage:[6,9],duration:1.05,reach:850,
    description:'Удерживай до половины заряда или дольше. Стрела пробивает две цели.'},
  whip:{base:'whip',name:'Хлыст',path:'lash',cost:7,damage:[4,7],duration:.67,reach:225},
  staff:{base:'grimoire',name:'Магический посох',path:'magic',cost:7,damage:[7,10],duration:.85,reach:720,
    tags:['magic','ranged','projectile'],color:'#6fdcff',description:'Выпускает сгусток магии. Убийство приносит магическую эссенцию.',
    attack:{mode:'projectile',shape:'projectile',visual:'staff',projectile:{visual:'orb',speed:760,hitRadius:9}}}
};
const stages=[['stick','sharpSpear'],['stringStick','sharpSpear'],['rustySword','shortBow','whip','staff']];
export function createClassShop(){
  let chosen=null;
  function stats(id,rank=1){
    if(id==='fist')return weaponStats(id);
    const def=gear[id],level=rank-1;
    const item={...weaponStats(def.base),...def,id,rank,starterCost:def.cost};
    item.damage=def.damage.map(n=>n+level*(id==='rustySword'?2:1));
    if(id==='rustySword')item.attack={...item.attack,halfAngle:Math.PI/3+level*Math.PI/36};
    if(id==='shortBow')item.attack={...item.attack,projectile:{...item.attack.projectile,pierce:2+level,misfireChance:0}};
    if(id==='whip'){item.reach+=25*level;item.duration*=.9**level}
    return item;
  }
  return {
    stats,
    stock(wave,ranks){
      if(!chosen){
        const ids=stages[Math.min(wave,3)-1];
        return {offers:ids.map(id=>({id,cost:gear[id].cost,rank:1}))};
      }
      const rank=ranks.get(chosen)+1;
      return {offers:rank<=6?[{id:chosen,cost:4*(rank-1),rank}]:[]};
    },
    purchase(offer,wallet){
      const {id,cost}=offer;
      if(!wallet.spend(cost))return false;
      if(stages[2].includes(id))chosen=id;
      return true;
    }
  };
}
