// «Путь героя» — единый редактируемый источник правды для прокачки PvP и «Соло с копией».
// Этот файл читают и интерфейс (src/paths.js), и сервер (src/darkTalents.js, rooms.js, duel.js).
//
// Как менять ветку:
//  • Название, подпись и описание таланта — поля name / kind / text.
//  • Стоимость в очках талантов — поле cost (по умолчанию 1).
//  • Числа механики — объект effect: серверные функции берут урон, радиус, длительность
//    и перезарядку прямо оттуда (см. src/darkTalents.js и src/duel.js).
//  • Новый талант — добавь объект в нужный уровень школы. id должен быть уникальным
//    среди всех школ; branch и tier проставляются автоматически.
//  • Уровень N (индекс tier) открывается, когда изучен хотя бы один талант уровня N-1.
//  • Уровень героя (и его внешний вид в src/art/levels.js) равен номеру самого
//    глубокого изученного уровня: 1, 2 или 3.

export const heroSchools=['archer','mage'];
export const heroSubclasses={archer:'forest',mage:'darkArts'};
export const heroSchoolNames={archer:'Тёмный лучник',mage:'Тёмная магия'};

export const heroTiers={
  archer:[
    // Уровень 1
    [
      {id:'veil',name:'И след пропал',kind:'Уворот · Shift / F',
        text:'Вместо кувырка оставляешь белое облако и исчезаешь на 3 с. Враг в радиусе 360 раскрывает тебя. Перезарядка 12 с.',
        cost:1,effect:{type:'veil',duration:3000,reveal:360,cooldown:12000}},
      {id:'squad',name:'Мой отряд рядом',kind:'Активная · R',
        text:'Три лука окружают ближайшего врага на расстоянии 600. После полной натяжки стреляют с интервалом 1 с, упреждая движение цели. Перезарядка 15 с.',
        cost:1,effect:{type:'squad',count:3,radius:600,cooldown:15000,interval:1000}},
      {id:'sight',name:'Зоркость',kind:'Пассивная',
        text:'Белый круг показывает точку упреждения с учётом скорости цели и натяжения. Стрелы летят без разброса.',
        cost:1,effect:{type:'sight'}}
    ],
    // Уровень 2
    [
      {id:'shadow',name:'Теневая стрела',kind:'Пассивная',
        text:'Каждые 2 с автоматически бьёт по самой дальней цели в радиусе 460 на 3 урона. Лук не требуется.',
        cost:1,effect:{type:'shadow',interval:2000,range:460,damage:3,speed:900}},
      {id:'swift',name:'Скорая тетива',kind:'Пассивная',
        text:'Лук натягивается на 25% быстрее.',
        cost:1,effect:{type:'drawSpeed',factor:.75}},
      {id:'pierce',name:'Пробивная стрела',kind:'Пассивная',
        text:'Стрела пробивает ещё одну цель.',
        cost:1,effect:{type:'pierce',extra:1}}
    ],
    // Уровень 3
    [
      {id:'volley',name:'Залп теней',kind:'Активная · T',
        text:'Пять стрел веером в сторону прицела, по 60% урона. Перезарядка 10 с.',
        cost:1,effect:{type:'volley',arrows:5,spread:.5,damageFactor:.6,cooldown:10000}},
      {id:'hunter',name:'Ловчий глаз',kind:'Пассивная',
        text:'Стрелы лука наносят +2 урона.',
        cost:1,effect:{type:'flatDamage',bow:2}},
      {id:'vigor',name:'Второе дыхание',kind:'Пассивная',
        text:'+10 к максимальному здоровью и лечение на 10 при изучении.',
        cost:1,effect:{type:'maxHp',amount:10}}
    ]
  ],
  mage:[
    // Уровень 1
    [
      {id:'hex',name:'Тёмная метка',kind:'Пассивная',
        text:'Твои попадания помечают врага на 4 с: он получает на 25% больше урона.',
        cost:1,effect:{type:'hex',duration:4000,bonus:.25}},
      {id:'leech',name:'Жатва душ',kind:'Пассивная',
        text:'Каждое попадание по врагу лечит тебя на 1 HP, не чаще раза в 0.3 с.',
        cost:1,effect:{type:'leech',heal:1,cooldown:300}},
      {id:'ward',name:'Щит тьмы',kind:'Активная · R',
        text:'Полностью поглощает следующий удар. Перезарядка 14 с.',
        cost:1,effect:{type:'ward',duration:5000,cooldown:14000}}
    ],
    // Уровень 2
    [
      {id:'orb',name:'Шар тьмы',kind:'Активная · T',
        text:'Медленный шар пробивает до трёх врагов и наносит 4 урона каждому. Перезарядка 8 с.',
        cost:1,effect:{type:'orb',damage:4,speed:520,pierce:3,cooldown:8000}},
      {id:'echo',name:'Эхо тьмы',kind:'Пассивная',
        text:'Каждое третье попадание наносит двойной урон.',
        cost:1,effect:{type:'echo',every:3}},
      {id:'shell',name:'Панцирь тьмы',kind:'Пассивная',
        text:'Весь получаемый урон снижается на 15%.',
        cost:1,effect:{type:'resist',percent:15}}
    ],
    // Уровень 3
    [
      {id:'nova',name:'Тёмная нова',kind:'Активная · V',
        text:'Взрыв вокруг героя радиусом 150 наносит 5 урона всем врагам рядом. Перезарядка 12 с.',
        cost:1,effect:{type:'nova',radius:150,damage:5,cooldown:12000}},
      {id:'pact',name:'Тёмный пакт',kind:'Пассивная',
        text:'+20 к максимальному здоровью и +10% урона.',
        cost:1,effect:{type:'maxHp',amount:20,damage:.1}},
      {id:'overload',name:'Перегрузка',kind:'Пассивная',
        text:'Стрелы лука наносят +3 урона.',
        cost:1,effect:{type:'flatDamage',bow:3}}
    ]
  ]
};

// Плоский список со служебными полями branch и tier (tier с нуля).
const arenaSecond=[
  {id:'blind',name:'Где я???',kind:'Активная · C',
    text:'Следующее попадание стрелой сужает обзор врага до 400 на 5 с. Промах не тратит заряд. Перезарядка после попадания — 15 с.',
    effect:{type:'blind',duration:5000,cooldown:15000}},
  {id:'robin',name:'Робин Грут',kind:'Пассивная',
    text:'Попади стрелой в упавшие кости фонтана — они сразу притянутся к тебе. Стрела продолжит полёт.',
    effect:{type:'robin'}},
  {id:'trail',name:'Я тут уже бывал',kind:'Пассивная',
    text:'Оставляешь личную тропу до конца матча. Через 5 с след загорается и даёт +30% к скорости на нём.',
    effect:{type:'trail'}}
];
const arenaThird=[
  {id:'night',name:'Теперь мой черёд',kind:'Активная · V',
    text:'На 10 с наступает ночь. Враги видят размытый силуэт. Скорость бега и натяжения +10%. Перезарядка 30 с.',
    effect:{type:'night',duration:10000,cooldown:30000}},
  {id:'marksman',name:'Я охотник',kind:'Пассивная',
    text:'Натягиваешь лук в 1,2 раза быстрее. Каждое попадание с вероятностью 50% наносит двойной урон.',
    effect:{type:'marksman'}},
  {id:'prey',name:'Ты цель',kind:'Пассивная',
    text:'Попадание ставит метку на 5 с. Второе попадание по метке ограничивает обзор врага до 300 на 5 с.',
    effect:{type:'prey'}}
];
const arenaMage=[
  {id:'fear',name:'Страх',kind:'Пассивная',
    text:'После попадания враг 1 с бежит от тебя и видит лишь в радиусе 200.',effect:{type:'fear'}},
  {id:'pulse',name:'Темный уворот',kind:'Уворот · Shift / F',
    text:'При рывке фиолетовая волна снижает скорострельность врагов в радиусе 1500 на 40% на 2 с.',effect:{type:'pulse'}},
  {id:'sentinels',name:'Мой щит',kind:'Активная · R',
    text:'На 10 с призывает трёх чудовищ. Каждое кружит вокруг тебя и поглощает одну стрелу. Перезарядка 20 с.',
    effect:{type:'sentinels',duration:10000,cooldown:20000}}
];
const variants={archer:{1:arenaSecond,2:arenaThird},mage:{0:arenaMage}};
export const allTalents=heroSchools.flatMap(branch=>
  heroTiers[branch].flatMap((list,tier)=>list.map(t=>({...t,branch,tier}))))
  .concat(heroSchools.flatMap(branch=>Object.entries(variants[branch]).flatMap(([tier,list])=>
    list.map(t=>({...t,branch,tier:Number(tier),cost:1})))));
const byId=new Map(allTalents.map(t=>[t.id,t]));

export function talentById(id){return byId.get(id)??null}
export function findTalent(branch,id){
  const talent=byId.get(id);
  return talent&&talent.branch===branch?talent:null;
}
export function tierTalents(branch,tier,arenaMode=false){
  if(arenaMode&&variants[branch]?.[tier])return variants[branch][tier];
  return heroTiers[branch]?.[tier]??[];
}
export function talentTier(branch,id){return findTalent(branch,id)?.tier??-1}
