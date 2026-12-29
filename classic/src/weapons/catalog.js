// Single source of truth for weapon balance, shop data, and combat behavior.
// `attack` selects a reusable shape or runtime. Add a new weapon here first.
export const items={
  fist:{name:'Кулаки',tags:['melee','physical'],color:'#ffcd88',damage:[1,4],duration:.32,reach:75,radius:16,description:'Быстрый удар в упор.'},
  stick:{name:'Палка',color:'#efbc72',damage:[2,4],duration:.44,reach:115,
    tags:['melee','physical'],description:'Короткий взмах по дуге.',
    attack:{mode:'melee',visual:'stick',shape:'cone',halfAngle:.82}},
  rustySword:{name:'Ржавый железный меч',starterCost:5,color:'#ffb77e',damage:[2,2],duration:.48,reach:125,
    tags:['melee','physical','area'],description:'Широкий взмах задевает всех врагов в секторе 120°.',
    attack:{mode:'melee',shape:'cone',visual:'sword',halfAngle:Math.PI/3}},
  poorBow:{name:'Ужасный лук',starterCost:5,color:'#ffcf87',damage:[3,5],duration:1.5,reach:760,
    tags:['ranged','physical','projectile'],description:'Минимум натяжения — 50%. Полный заряд усиливает урон и заметно уменьшает разброс.',
    attack:{mode:'projectile',shape:'projectile',visual:'bow',projectile:{visual:'arrow',speed:740,pierce:1,
      spread:Math.PI/9,minCharge:.5,fullChargeSpread:.3}}},
  stake:{name:'Заточенная палка',starterCost:5,color:'#efbc72',damage:[1,3],duration:.58,reach:174,
    tags:['melee','physical','piercing'],description:'Копьё. Пронзает всех врагов по прямой перед героем.',
    attack:{mode:'melee',shape:'line',visual:'spear',width:14}},
  spear:{name:'Ясеневое копьё',school:'knight',color:'#ffc06d',price:.32,damage:[4,7],duration:.58,reach:230,
    tags:['melee','physical','piercing'],
    description:'Пронзает всех врагов на одной линии.',shop:'Кузница гвардии',
    attack:{mode:'melee',shape:'line',visual:'spear',width:12}},
  bow:{name:'Охотничий лук',school:'archer',color:'#81e3ac',price:.43,damage:[3,6],duration:2,reach:920,
    tags:['ranged','physical','projectile','piercing'],
    description:'Минимум натяжения — 50%. Полный заряд усиливает урон и точность; стрела пробивает до трёх врагов. Шанс осечки — 1%.',shop:'Лавка лесного стрелка',
    attack:{mode:'projectile',shape:'projectile',visual:'bow',projectile:{visual:'arrow',speed:900,pierce:3,hitRadius:3,
      spread:Math.PI/30,minCharge:.5,fullChargeSpread:.18,
      misfireChance:.01,misfireDamage:1,misfirePierce:1}}},
  whip:{name:'Адский хлыст',school:'mage',color:'#ff805e',price:.56,damage:[5,8],duration:.92,reach:275,
    tags:['melee','magic','fire','area'],
    description:'Огненный взмах поражает всех в широком секторе перед героем.',shop:'Адская мастерская',
    attack:{mode:'melee',shape:'cone',visual:'whip',halfAngle:1.05}},
  grimoire:{name:'Гримуар некроманта',school:'darkMage',color:'#cb9bff',price:.68,damage:[4,6],duration:1.55,reach:300,
    tags:['magic','dark','area','healing'],
    description:'Волна вокруг героя. За каждого поражённого врага возвращает 1 HP, до 5 HP.',shop:'Лавка некроманта',
    attack:{mode:'melee',shape:'circle',visual:'aura',effects:[{type:'heal',perTarget:1,maxTotal:5}]}}
};

export const weapons=Object.keys(items).filter(id=>items[id].price);
export const starters=Object.keys(items).filter(id=>items[id].starterCost);
export const maxRank=3;

export function weaponStats(id,rank=1){
  const item=items[id];
  if(!item)throw new Error(`Unknown weapon: ${id}`);
  return {...item,id,rank,damage:item.damage.map(n=>n+rank-1)};
}
