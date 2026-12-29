import {configureWeapons,defaultsFor,heroIds,isUnit,practiceItem,rankLimit,saveWeapon,settingsFor,specs,unitIds} from './armory.js';
import {equipWeapon,resetAttack} from './weapons.js';
import {attackStats} from './progression/model.js';
import {sketch} from './itemArt.js';
import {tagGroups,tagBadges} from './weapons/tags.js';
import {roles,units,weapons,loadProfiles,skeletonDamage} from './units/catalog.js';
import {newUnitIds,newUnits,getNewUnits} from './units/newUnits.js';
import {regroup,rectangle} from './units/formation.js';
import {editUnit} from './units/editor.js';
import {drawSkeleton} from './enemies.js';
import {drawArcherPortrait} from './allies.js';
import {drawPlayer,player} from './player.js';
import {dummy} from './practice.js';
import './armory.css';

const $=id=>document.getElementById(id);
const menu=$('armory'),list=$('kit-list'),details=$('kit-details'),editor=$('weapon-editor');
const names={hero:'Герой',...roles,...Object.fromEntries(newUnitIds.map(id=>[id,newUnits[id].name])),dummy:'Манекен'};
const lore={
  infantry:'Преследует героя, вблизи замедляется. При тяжёлом ранении уходит к стене и лечится. При лечении может стать ветераном, а в страхе — агитатором.',
  brave:'Командир со щитом. Вне боя находит самую большую группу свободных рядовых и зовёт всех в отряд. При отступлении или гибели храбреца строй распадается. В тренировке ведёт малый патруль.',
  veteran:'Командир в позолоченной броне. Собирает отряд в радиусе 400. Бойцы остаются в строю даже при тяжёлом ранении. После гибели командира его заменяет сильнейший. В тренировке ведёт большой патруль.',
  conscript:'Испуганный скелет, завербованный агитатором. Держится около знаменосца и продолжает бой при тяжёлом ранении.',
  agitator:'Раненый испуганный рядовой с шансом 5% становится агитатором у стены. Зазывает бойцов в радиусе 165 и ведёт толпу из 10–20 скелетов.',
  archer:'Союзник. Выбирает цель в любом направлении и ищет выход из окружения. Каждая стрела поражает одну цель. При осечке лучник на 2 секунды прекращает движение и стрельбу.',
  hero:'Движение — WASD или стрелки. Уворот — Shift во время движения. Удар — ЛКМ или пробел. Таланты — E. В тренировке меняйте оружие через Q, на арене покупайте его в лавке.',
  dummy:'Бессмертная цель для испытания оружия. Счётчики учитывают только удары по манекену. Нажмите R для сброса результатов.'
};
const fmt=n=>Number(n.toFixed(2)).toLocaleString('ru');
const damage=(a,b)=>a===b?String(a):`${a}–${b}`;
const stats=rows=>`<dl>${rows.map(([name,v])=>`<div><dt>${name}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

function placeholderPortrait(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=168;
  const c=canvas.getContext('2d');
  c.fillStyle='#1a1a2e';
  c.beginPath();c.arc(84,84,60,0,Math.PI*2);c.fill();
  c.strokeStyle='#806748';
  c.lineWidth=3;c.stroke();
  return canvas;
}
function portrait(id,data){
  if(newUnitIds.includes(id))return placeholderPortrait();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=168;
  const c=canvas.getContext('2d');
  c.translate(84,91);c.imageSmoothingEnabled=false;
  if(id==='dummy')dummy.draw.call({x:0,y:0,effects:[]},c);
  else if(id==='hero')drawPlayer(c,{...player,x:0,y:16,facing:1,vx:0,vy:0,hurtFlash:0,dodge:null});
  else if(id==='archer')drawArcherPortrait(c);
  else{
    const type={...units[id],...data[id]};
    if(type.weapon==='standard'||type.weapon==='spear'){c.translate(-12,23);c.scale(.8,.8)}
    drawSkeleton(c,{x:0,y:0,hp:type.hp,maxHp:type.hp,type,facing:1,lastStrike:-1,holding:true,phase:0},0);
  }
  return canvas;
}

function weaponForm(id,after){
  const form=editor.querySelector('form'),fields=$('armory-fields'),error=form.querySelector('output');
  form.querySelector('h2').textContent=practiceItem(id).name;
  form.querySelector('p').textContent=(isUnit(id)?'Параметры заменят настройки этого оружия у всех его носителей. ':'Базовые значения до улучшений и талантов. ')+
    'Сохраняется в этом браузере. В тренировке применяется сразу, на арене — со следующего забега.';
  function render({tags,...values}){
    $('tag-options').innerHTML=tagGroups.map(([title,group])=>
      `<strong>${title}</strong><div class="weapon-tags">${Object.entries(group).map(([key,name])=>
        `<button type="button" data-tag="${key}" aria-pressed="${tags.includes(key)}">${name}</button>`
      ).join('')}</div>`).join('');
    fields.replaceChildren();error.textContent='';
    for(const [key,value] of Object.entries(values)){
      const [name,min,max,step]=specs(id,key);
      const label=document.createElement('label'),input=document.createElement('input');
      Object.assign(input,{type:'number',name:key,value,min,max,step,required:true});
      input.oninput=()=>{
        const {low,high}=form.elements;
        if(high)high.setCustomValidity(high.valueAsNumber<low.valueAsNumber?'Максимум меньше минимального урона':'');
      };
      label.append(name,input);fields.append(label);
    }
  }
  $('tag-options').onclick=e=>{
    const tag=e.target.closest('[data-tag]');
    if(tag)tag.setAttribute('aria-pressed',String(tag.getAttribute('aria-pressed')!=='true'));
  };
  render(settingsFor(id));
  $('weapon-reset').onclick=()=>render(defaultsFor(id));
  $('weapon-cancel').onclick=()=>editor.close();
  form.onsubmit=e=>{
    e.preventDefault();
    const values=Object.fromEntries([...fields.querySelectorAll('input')].map(i=>[i.name,i.valueAsNumber]));
    values.tags=[...$('tag-options').querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.tag);
    try{saveWeapon(id,values)}
    catch{error.textContent='Не удалось сохранить настройки в браузере.';return}
    editor.close();after();
  };
  editor.showModal();
}

export function createArmory({training,clearInput,refreshUnits,stopDevPunch}){
  let tab='weapons',selected='fist',equipped='fist',rank=1,level=1;
  function equip(id,tier){
    resetAttack();configureWeapons();
    equipped=id;rank=tier;
    equipWeapon(practiceItem(id,tier));
  }
  function choose(id){
    selected=id;level=id===equipped?rank:1;
    render();details.scrollTop=0;
  }
  function group(title,ids,data){
    const heading=document.createElement('h3');heading.textContent=title;list.append(heading);
    for(const id of ids){
      const b=document.createElement('button');
      b.dataset.entry=id;b.setAttribute('aria-pressed',String(selected===id));
      if(tab==='weapons'){
        const item=practiceItem(id);
        b.style.color=item.color;b.innerHTML=sketch(id);
        b.append(item.name);
        if(id===equipped&&training())b.insertAdjacentHTML('beforeend','<b title="В руках">✓</b>');
      }else b.append(portrait(id,data),names[id]);
      b.onclick=()=>{
        choose(id);
        list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      };
      list.append(b);
    }
  }
  function showWeapon(){
    const id=selected,item=practiceItem(id,level),a=item.attack,p=a?.projectile;
    const actual=training()?attackStats(item,player):item;
    const shapes={line:a?.single?'Одна цель':'Линия',cone:'Сектор',circle:'Вокруг героя'};
    const rows=[['Урон',damage(...actual.damage)],['Интервал',fmt(actual.duration)+' с'],['Дальность',item.reach]];
    if(p)rows.push(['Скорость стрелы',p.speed],['Целей',p.pierce],['Осечка',fmt(p.misfireChance*100)+'%']);
    if(a?.halfAngle)rows.push(['Угол',fmt(a.halfAngle*360/Math.PI)+'°']);
    if(a?.width)rows.push(['Ширина',a.width*2]);
    if(item.radius)rows.push(['Радиус',item.radius]);
    if(item.price)rows.push(level===1?['Цена без скидки',fmt(item.price*100)+'% костей']:['Улучшение','40% костей']);
    if(item.starterCost)rows.push(['Первая лавка',`${item.starterCost} костей`]);
    if(isUnit(id)&&!p)rows.push(['От края бойца',settingsFor(id).reach]);
    details.innerHTML=`<div class="kit-head" style="color:${item.color}">${sketch(id)}
      <div><small>${p?'Снаряд':shapes[a?.shape]??'Ближний бой'}</small><h3>${item.name}</h3></div></div>
      ${tagBadges(item.tags)}<p>${item.description}</p>
      ${rankLimit(id)>1?`<label>Уровень <select id="kit-rank">${Array.from({length:rankLimit(id)},(_,i)=>`<option value="${i+1}" ${level===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label>`:''}
      ${stats(rows)}
      <p class="kit-note">${training()?'Урон и интервал учитывают таланты героя. Смена оружия бесплатна и действует только в тренировке.':'Испытать оружие можно в тренировке через Q.'}</p>
      <div class="kit-actions">${training()?'<button id="kit-equip">Взять в руки</button>':''}<button id="kit-edit">Изменить оружие</button></div>`;
    if($('kit-rank'))$('kit-rank').onchange=e=>{level=Number(e.target.value);showWeapon()};
    if(training())$('kit-equip').onclick=()=>{
      stopDevPunch();equip(id,level);menu.close();
    };
    $('kit-edit').onclick=()=>weaponForm(id,()=>{
      if(training()){
        if(isUnit(id))refreshUnits();
        equip(equipped,rank);
      }
      render();
    });
  }
  function showUnit(data){
    const id=selected,u=data[id],rows=[];
    if(newUnitIds.includes(id)){
      details.innerHTML=`<div class="kit-head"><div><small>${newUnits[id].name}</small><h3>${names[id]}</h3></div></div>
        ${tagBadges(u?.tags)}<p>Новый тип без параметров. Теги задаются отдельно.</p>`;
      details.querySelector('.kit-head').prepend(portrait(id,data));
      return;
    }
    let type='Противник',extra='';
    if(id==='dummy'){
      type='Тренировочная цель';
      rows.push(['Здоровье','∞'],['Радиус',dummy.radius],['Скорость',0]);
      if(training())rows.push(['Попадания',dummy.hits],['Полученный урон',dummy.damage]);
    }else if(id==='hero'){
      type='Игрок';
      rows.push(['Здоровье',`${player.hp} / ${player.maxHp}`],['Скорость',player.speed],['Радиус',player.radius],
        ['Доп. урон','+'+player.damageBonus],['Скорость атак','+'+player.haste+'%'],['Снижение урона',player.armor+'%'],['HP за убийство',player.leech??0]);
      if(training())extra='В руках: '+practiceItem(equipped).name;
    }else{
      type=id==='archer'?'Союзник':`Противник · ур. ${units[id].level}`;
      const dealt=id==='archer'?n=>n:skeletonDamage;
      rows.push(['Здоровье',u.hp],['Скорость',fmt(u.speed)],['Порог страха',`${u.fearBase-2}–${u.fearBase+2}`],
        ['Урон',damage(dealt(u.damage),dealt(u.maxDamage??u.damage))],['Интервал',fmt(u.attackInterval)+' с'],['Дальность',u.reach]);
      if(u.arrowSpeed){
        rows.push(['Скорость стрелы',u.arrowSpeed],['Осечка',u.misfire+'%']);
        extra=data.preview?'Три лучника включены в тренировке.':'Три лучника отключены. Их можно включить в редакторе бойца.';
      }else{
        const block=!units[id].reformed;
        rows.push(['HP в строю',fmt(u.hp*regroup.bonus*(block?rectangle.hp:1))],['В ближнем бою',fmt(u.speed*48/79.5)],['Радиус',units[id].radius]);
        extra='В тренировке скелеты пассивны. Дальность удара указана от края бойца.';
      }
    }
    details.innerHTML=`<div class="kit-head"><div><small>${type}</small><h3>${names[id]}</h3></div></div>
      <p>${lore[id]}</p>${u?`<h4>Оружие · ${weapons[u.weapon].name}</h4>${tagBadges(settingsFor('unit-'+u.weapon).tags)}`:''}
      ${stats(rows)}<p class="kit-note">${extra}</p>
      ${u?'<div class="kit-actions"><button id="kit-unit-edit">Изменить бойца</button><button id="kit-weapon">К оружию</button></div>':''}`;
    details.querySelector('.kit-head').prepend(portrait(id,data));
    if(!u)return;
    $('kit-unit-edit').onclick=()=>editUnit(id,role=>{refreshUnits();choose(role)});
    $('kit-weapon').onclick=()=>{tab='weapons';choose('unit-'+u.weapon);list.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'})};
  }
  function render(){
    for(const b of menu.querySelectorAll('[data-kit]'))b.setAttribute('aria-pressed',String(b.dataset.kit===tab));
    const scroll=list.scrollTop,left=list.scrollLeft;list.replaceChildren();
    if(tab==='weapons'){
      group('Оружие героя',heroIds);
      group('Оружие бойцов',unitIds);
      showWeapon();
    }else{
      const data={...loadProfiles(),...getNewUnits()};
      group('Герой и союзники',['hero','archer'],data);
      group('Скелеты',Object.keys(roles).filter(k=>k!=='archer'),data);
      group('Тренировка',['dummy'],data);
      group('Новые типы',newUnitIds,data);
      showUnit(data);
    }
    list.scrollTop=scroll;list.scrollLeft=left;
  }
  for(const b of menu.querySelectorAll('[data-kit]'))b.onclick=()=>{
    tab=b.dataset.kit;choose(tab==='weapons'?equipped:'infantry');
    list.scrollTop=list.scrollLeft=0;
    list.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
  };
  function open(){
    clearInput();tab='weapons';choose(equipped);menu.showModal();
    list.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'});
  }
  function close(){if(!editor.open&&!$('unit-editor').open)menu.close()}
  $('practice-kit').onclick=$('open-editor').onclick=open;
  $('kit-close').onclick=close;
  return {open,close,get visible(){return menu.open},reset(){equipped='fist';rank=1}};
}
