// Stable IDs are shared by the wheel, the editor, shop specializations and saves.
export const branches=[
  {id:'archer',name:'Лесной отряд',color:'#7ee8ac',subclasses:[
    {id:'forest',name:'Тёмные лучники',color:'#82c793'},
    {id:'beasts',name:'Звериный зов',color:'#d0a765'},
    {id:'unknown',name:'Неизведанное',color:'#d6d0bd'}
  ]},
  {id:'mage',name:'Магия',color:'#79cbff',subclasses:[
    {id:'hellfire',name:'Адская магия',color:'#ff6848'},
    {id:'darkArts',name:'Тёмная магия',color:'#b57aff'},
    {id:'lightMagic',name:'Светлая магия',color:'#ffd56a'}
  ]},
  {id:'knight',name:'Рыцарство',color:'#ffbd69',subclasses:[
    {id:'bandit',name:'Бандит',color:'#f47c58'},
    {id:'royalGuard',name:'Королевская гвардия',color:'#8fc8ff'},
    {id:'militia',name:'Народное ополчение',color:'#d7b778'}
  ]},
  {id:'darkMage',name:'Некромантия',color:'#cc94ff',subclasses:[
    {id:'brokenCross',name:'Разрушенный крест',color:'#cf6575'},
    {id:'necromancer',name:'Некромант',color:'#94d8ed'}
  ]}
];
export const paths=new Map([['general',{id:'general',name:'Общие таланты'}]]);
for(const school of branches){
  paths.set(school.id,school);
  for(const sub of school.subclasses)paths.set(sub.id,{...sub,parent:school.id});
}

// Initial passive bonuses for branches that have never been edited.
const starters={
  knight:[['Закалка','health',15],['Стальная воля','armor',6]],
  militia:[['Общий строй','armor',8],['Стойкость','health',18]],
  archer:[['Быстрый шаг','speed',14],['Точный удар','damage',1]],
  forest:[['Зоркий глаз','damage',2],['Быстрая тетива','haste',12]],
  mage:[['Поток силы','haste',8],['Искра','damage',1]],
  hellfire:[['Раскалённый удар','damage',2],['Пламя ярости','haste',12]],
  darkMage:[['Похищение жизни','leech',1],['Запас сил','health',12]],
  necromancer:[['Сбор душ','leech',2],['Костяная броня','armor',8]]
};
export function initialTree(id){
  const nodes=[{id:'root',name:paths.get(id).name,x:0,y:0,effect:'root',value:0,cost:0}];
  const links=[];
  for(const [name,effect,value] of starters[id]??[]){
    const i=nodes.length,key=`skill${i}`;
    links.push([nodes.at(-1).id,key]);
    nodes.push({id:key,name,x:i*155,y:i%2?-70:0,effect,value,cost:i});
  }
  return {nodes,links};
}
