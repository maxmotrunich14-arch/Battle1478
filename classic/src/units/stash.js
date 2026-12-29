// Хранилище для определений новых типов юнитов и оружий.
const key='arena-new-units-v1';
export function loadStash(){
  try{return JSON.parse(localStorage.getItem(key))??{}}
  catch{return {}}
}
export function saveStash(data){
  localStorage.setItem(key,JSON.stringify(data));
}
