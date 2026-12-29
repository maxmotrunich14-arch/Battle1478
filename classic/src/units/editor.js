import {roles,weapons,choices,fieldsFor,profiles,loadProfiles,saveProfiles} from './catalog.js';
import {unitPreset} from '../armory.js';

const editor=document.querySelector('#unit-editor');
const form=editor.querySelector('form');
const role=form.querySelector('#unit-role'),weapon=form.querySelector('#unit-weapon');
const preview=form.querySelector('#ally-preview');
const stats=form.querySelector('#unit-stats'),gear=form.querySelector('#weapon-stats');
const message=form.querySelector('output');
let draft,current;

for(const [id,label] of Object.entries(roles)){
  role.add(new Option(`${id==='archer'?'Союзник':'Противник'} · ${label}`,id));
}
function render(){
  const unit=draft[current];
  message.value='';
  role.value=current;
  preview.checked=draft.preview;
  weapon.replaceChildren(...choices(current).map(id=>new Option(weapons[id].name,id)));
  weapon.value=unit.weapon;
  stats.replaceChildren();
  gear.replaceChildren();
  for(const [key,[name,min,max,step]] of Object.entries(fieldsFor(current))){
    const label=document.createElement('label');
    const input=document.createElement('input');
    Object.assign(input,{type:'number',name:key,min,max,step,required:true,value:unit[key]});
    input.oninput=()=>{
      unit[key]=input.valueAsNumber;
      if(current==='archer'&&['damage','maxDamage'].includes(key)){
        form.elements.maxDamage.setCustomValidity(unit.damage>unit.maxDamage?'Максимум меньше минимального урона':'');
      }
    };
    label.append(name,input);
    (['hp','speed','fearBase'].includes(key)?stats:gear).append(label);
  }
  form.querySelector('#unit-note').textContent=current==='archer'
    ?'Лучники стреляют по скелетам. На арене призыв пока закрыт.'
    :'Значения до бонусов строя. Дальность отсчитывается от края бойца. Смена оружия заменит его параметры только у выбранного типа.';
}
export function editUnit(id,onSave){
  draft=loadProfiles();
  current=id;
  render();
  editor.onclose=()=>{if(editor.returnValue==='save')onSave(current)};
  editor.returnValue='';
  editor.showModal();
}
role.onchange=()=>{
  if(!form.reportValidity()){role.value=current;return}
  current=role.value;
  render();
};
weapon.onchange=()=>{
  const choice=weapon.value;
  const unit=draft[current];
  for(const input of stats.querySelectorAll('input')){
    if(!input.reportValidity()){weapon.value=unit.weapon;return}
  }
  unit.weapon=choice;
  for(const key of Object.keys(fieldsFor(current))){
    if(key in weapons[choice])unit[key]=unitPreset(choice)[key];
  }
  render();
};
preview.onchange=()=>{draft.preview=preview.checked};
form.querySelector('#unit-reset').onclick=()=>{
  draft[current]=profiles()[current];
  render();
};
form.querySelector('#editor-cancel').onclick=()=>editor.close();
form.onsubmit=e=>{
  e.preventDefault();
  try{saveProfiles(draft)}
  catch{message.value='Не удалось сохранить. Проверьте доступ браузера к хранилищу.';return}
  editor.close('save');
};
