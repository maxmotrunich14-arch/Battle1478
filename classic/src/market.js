import './market.css';
import {sfx} from './audio.js';
import {createInventory} from './inventory.js';
import {createClassShop} from './classShop.js';
import {drawStall,stall,slotSpacing,stallScale,footprint,apothecary} from './stall.js';
import {keepOutside} from './stallCollision.js';
import {equipWeapon} from './weapons.js';
import {sketch} from './itemArt.js';
import {tagBadges} from './weapons/tags.js';
import {createMarketFocus} from './marketFocus.js';
import {arrivalFrame,arrivalSeconds,drawPortal} from './stallPortal.js';

import {attackStats} from './progression/model.js';
import {player} from './player.js';
const $=id=>document.getElementById(id);
const ring=$('gear-ring'),bag=$('bag'),wave=$('wave'),next=$('next-wave');
const counter=$('counter'),tip=$('item-tip'),notice=$('notice');
const tonic={id:'tonic',name:'Зелье здоровья',color:'#ff979c',description:'Юный аптекарь · одна покупка за раунд. Лечит сразу.'};
let showDevStats=false;

let positionCounterTip=null;
function hideTip(){
  positionCounterTip=null;
  if(tip.matches(':popover-open'))tip.hidePopover();
}
function describe(button,item,price){
  const title=price&&item.rank>1?`Улучшить · ${item.name}`:item.name;
  const payment=`Кости: ${price}`;
  button.setAttribute('aria-label',title+(price?` · ${payment}`:''));
  button.style.setProperty('--ink',item.color);
  button.innerHTML=price?`<div class="relic">${sketch(item.id)}</div><b>${price}</b>`:`<div class="relic">${sketch(item.id)}</div>`;
  function position(){
    const box=button.getBoundingClientRect();
    if(price){
      const shelf=counter.getBoundingClientRect();
      const right=box.right+28,left=box.left-tip.offsetWidth-28;
      if(right+tip.offsetWidth<innerWidth-6){
        tip.style.left=right+'px';
      }else if(left>=6){
        tip.style.left=left+'px';
      }else{
        tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,box.left+(box.width-tip.offsetWidth)/2))+'px';
      }
      tip.style.top=Math.max(6,Math.min(innerHeight-tip.offsetHeight-6,box.top+box.height/2-tip.offsetHeight/2))+'px';
      return;
    }
    tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,box.left+(box.width-tip.offsetWidth)/2))+'px';
    tip.style.top=Math.max(6,box.top-tip.offsetHeight-38)+'px';
  }
  function show(){
    const actual=item===tonic?null:attackStats(item,player);
    const stats=item===tonic?'+35 HP':`${actual.damage.join('–')} урона · ${Number(actual.duration.toFixed(2)).toLocaleString('ru')} с · дальность ${item.reach}${item.rank>1?' · ур. '+item.rank:''}`;
    tip.innerHTML=`<strong>${title}</strong>${tagBadges(item.tags)}${price?`<div>${payment}</div>`:''}${showDevStats||item.starterCost||item===tonic?`<div>${stats}</div>${item.description??''}`:''}`;
    tip.style.setProperty('--ink',item.color);
    tip.showPopover();
    positionCounterTip=price?position:null;
    position();
  }
  button.onpointerenter=show;
  button.onpointerleave=hideTip;
  button.onfocus=()=>{if(button.matches(':focus-visible'))show()};
  button.onblur=hideTip;
}


export function createMarket(hero,wallet,clearInput,syncCurrency,otherPickups){
  let inventory,battle,shop,timeout,arrival=0,leaving=false;
  const tokens={honor:$('honor-count'),fear:$('fear-count'),magic:$('magic-count'),aim:$('aim-count')};
  function reveal(key){
    const row=tokens[key].parentElement;
    row.classList.add('discovered');
    row.tabIndex=0;
    row.setAttribute('aria-label',row.dataset.tip);
  }
  const focus=createMarketFocus(hero);
  const funds=document.createElement('output');
  funds.id='camp-bones';
  funds.hidden=true;
  counter.after(funds);
  function updateFunds(){
    const text=`Кости: ${wallet.unlimited?'∞':wallet.collected}`;
    if(funds.textContent!==text)funds.textContent=text;
  }
  function message(text){
    notice.textContent=text;notice.hidden=false;
    clearTimeout(timeout);
    timeout=setTimeout(()=>notice.hidden=true,1800);
  }
  function sync(){
    const item=inventory.current;
    equipWeapon(item);
    bag.innerHTML=`${sketch(item.id)} Инвентарь · Q`;
    syncCurrency();
    updateFunds();
  }
  function close(){hideTip();ring.close()}
  function reset(arenaBattle){
    close();
    focus.reset();
    leaving=false;
    arrival=0;
    battle=arenaBattle;
    shop=battle?createClassShop():null;
    $('arena-coins').hidden=!battle;
    for(const token of Object.values(tokens)){
      token.textContent='0';
      const row=token.parentElement;
      row.classList.remove('discovered');
      row.removeAttribute('tabindex');
      row.setAttribute('aria-label','Неизвестная валюта');
    }
    inventory=createInventory(wallet,shop);
    $('run-info').hidden=!battle;
    next.hidden=counter.hidden=funds.hidden=notice.hidden=true;
    counter.replaceChildren();
    wave.textContent='Раунд - 1';
    sync();
  }
  function stock(){
    keepOutside(hero,footprint);
    for(const p of otherPickups?.puddles??[]){
      if(p.soak)continue;
      const pickup={x:p.x,y:p.y-18,radius:hero.radius+4};
      keepOutside(pickup,footprint);
      p.x=pickup.x;p.y=pickup.y+18;
    }
    const v=inventory.visit;
    const goods=[...v.offers,{id:'tonic',cost:v.healCost}];
    counter.replaceChildren();
    goods.forEach(({id,cost,rank},index)=>{
      const item=id==='tonic'?tonic:shop.stats(id,rank);
      const button=document.createElement('button');
      button.dataset.item=id;
      const spacing=100/5;
      button.style.left=`${50+(item===tonic?apothecary.x/slotSpacing:index-(v.offers.length-1)/2)*spacing}%`;
      if(item===tonic)button.style.top=`${(apothecary.y-8)/slotSpacing*spacing}cqw`;
      button.style.width=`${spacing*.85}%`;
      describe(button,item,cost);
      button.onclick=()=>{
        hideTip();
        if(item===tonic&&hero.hp>=hero.maxHp){message('Здоровье уже полное');return}
        if(!wallet.unlimited&&wallet.collected<cost){message(`Не хватает костей: ${cost-wallet.collected}`);return}
        if(item===tonic?inventory.heal(hero):inventory.buy(id)){
          sfx.purchase();
          if(item===tonic)button.remove();
          else counter.querySelectorAll('button:not([data-item="tonic"])').forEach(b=>b.remove());
          sync();
          message(wallet.unlimited?`${item.name} · DEV · ∞`:`${item.name} · Кости −${cost}`);
        }
      };
      counter.append(button);
    });
    funds.hidden=false;
    funds.style.opacity='0';
    updateFunds();
    counter.hidden=false;
    counter.inert=true;
    counter.style.opacity='0';
    next.textContent=`Начать раунд ${battle.round+1} →`;
  }
  next.onclick=()=>{
    if(!inventory.visit||leaving||arrival<arrivalSeconds||wallet.piles.length||!battle.nextWaveReady)return;
    hideTip();
    leaving=counter.inert=next.hidden=notice.hidden=true;
  };
  function update(school,dt){
    const label=`Раунд - ${battle.round}${battle.cleared?' · Победа':` · Волна ${battle.wave}/${battle.round}`}`;
    if(wave.textContent!==label)wave.textContent=label;
    if(leaving){
      arrival=Math.max(0,arrival-dt*1.8);
      funds.style.opacity=counter.style.opacity=String(arrivalFrame(arrival).goods);
      if(!arrival){
        leaving=false;
        funds.hidden=counter.hidden=true;
        counter.replaceChildren();
        inventory.leave();
        battle.continueWaves();
      }
    }else if(battle.cleared&&!inventory.visit){
      inventory.arrive(battle.round,school);
      arrival=0;
      stock();
    }else if(inventory.visit&&arrival<arrivalSeconds){
      arrival=Math.min(arrivalSeconds,arrival+dt);
      funds.style.opacity=counter.style.opacity=String(arrivalFrame(arrival).goods);
      if(arrival===arrivalSeconds){
        counter.inert=false;
        message('Оружие в центре · зелье у юного аптекаря справа');
      }
    }
  }
  function syncFunds(){
    for(const key in tokens){
      const value=String(battle.loot.balances[key]);
      if(tokens[key].textContent===value)continue;
      tokens[key].textContent=value;
      if(value!=='0'&&!tokens[key].parentElement.classList.contains('discovered')){
        reveal(key);
      }
    }
    if(!inventory.visit||leaving)return;
    updateFunds();
    next.hidden=arrival<arrivalSeconds||wallet.piles.length>0;
    next.disabled=!battle.nextWaveReady;
    next.textContent=next.disabled?'Отряд собирается…':`Начать раунд ${battle.round+1} →`;
  }
  function open(){
    if(!battle||!hero.hp||ring.open)return;
    clearInput();hideTip();
    ring.replaceChildren();
    const owned=inventory.owned;
    owned.forEach((item,i)=>{
      const angle=i*2*Math.PI/owned.length-Math.PI/2;
      const button=document.createElement('button');
      button.style.left=`${50+36*Math.cos(angle)}%`;
      button.style.top=`${50+36*Math.sin(angle)}%`;
      button.dataset.item=item.id;
      button.setAttribute('aria-pressed',String(inventory.current.id===item.id));
      describe(button,item);
      button.onclick=()=>{inventory.equip(item.id);sync();close()};
      ring.append(button);
    });
    ring.showModal();
    ring.focus();
  }
  ring.onclick=e=>{if(e.target===ring)close()};
  ring.onclose=hideTip;
  bag.onclick=open;
  function draw(c,time,scale){
    if(!inventory.visit)return;
    // Same projection as the canvas, including camera shake/zoom and device scale.
    const matrix=c.getTransform(),ratio=matrix.a/scale;
    const x=(matrix.e+matrix.a*stall.x)/ratio,y=(matrix.f+matrix.d*stall.y)/ratio;
    const size=5*slotSpacing*stallScale*scale;
    c.save();c.translate(stall.x,stall.y);c.scale(stallScale,stallScale);
    if(arrival<arrivalSeconds){
      const {portal,emerge}=arrivalFrame(arrival);
      drawPortal(c,inventory.visit,arrival,portal);
      const size=.38+.62*emerge;
      c.translate(0,-78*(1-size)-36*(1-emerge));
      c.scale(size,size);
      c.globalAlpha*=emerge;
    }
    drawStall(c,inventory.visit,time);
    c.restore();
    const placement=`translate(${(x-size/2).toFixed(2)}px,${y.toFixed(2)}px)`;
    if(placement!==lastPlacement||size!==lastSize){
      counter.style.width=size+'px';
      counter.style.transform=placement;
      funds.style.left=x+'px';
      funds.style.top=(y+size*.23)+'px';
      lastPlacement=placement;lastSize=size;
      positionCounterTip?.();
    }
  }
  let lastPlacement,lastSize;
  return {reset,update,open,close,draw,syncFunds,view:focus.view,
    get atCamp(){return !!inventory.visit},
    setDevStats(enabled){showDevStats=enabled;hideTip()},
    resolveCollision(){if(inventory.visit)keepOutside(hero,footprint)},
    get inFront(){return !!inventory.visit&&hero.y>=stall.y&&hero.y<stall.y+180&&hero.x>footprint.left-40&&hero.x<footprint.right+40},
    get collectBones(){return !!inventory.visit&&(leaving||arrivalFrame(arrival).goods>0)},
    updateCamera(dt){focus.update(dt,!!inventory.visit&&!leaving)},
    get visible(){return ring.open}};
}
