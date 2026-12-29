import {loadStash} from './stash.js';
// Новые типы юнитов без параметров: только id, название и теги.
export const newUnitIds=['skeleton','human','undead','demon'];
export const newUnits={
  skeleton:{id:'skeleton',name:'Скелет',tags:['skeleton']},
  human:{id:'human',name:'Человек',tags:['human']},
  undead:{id:'undead',name:'Нежить',tags:['undead']},
  demon:{id:'demon',name:'Нечесть',tags:['demon']}
};
export function getNewUnits(){
  const stored=loadStash();
  return {...newUnits,...stored};
}
