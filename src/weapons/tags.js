export const tagGroups=[
  ['Дистанция',{melee:'Ближнее',ranged:'Дальнобойное'}],
  ['Тип и стихия',{physical:'Физическое',magic:'Магическое',fire:'Огненное',ice:'Ледяное',lightning:'Электрическое',poison:'Ядовитое',dark:'Тёмное',light:'Светлое'}],
  ['Особенности',{projectile:'Снаряд',piercing:'Пробивающее',area:'По площади',healing:'Лечащее'}],
  ['Тип',{skeleton:'Скелет',human:'Человек',undead:'Нежить',demon:'Нечесть','?':'?'}]
];
const labels=Object.assign({},...tagGroups.map(([,group])=>group));
export function cleanTags(input,fallback=[]){
  const selected=Array.isArray(input)?input:fallback;
  return Object.keys(labels).filter(key=>selected.includes(key));
}
export function tagBadges(tags){
  const badges=cleanTags(tags).map(key=>`<span data-tag="${key}">${labels[key]}</span>`);
  return badges.length?`<div class="weapon-tags">${badges.join('')}</div>`:'';
}
