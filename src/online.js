import './style.css';
import './online.css';
import './art/banner.js';
import {boneIconUrl} from './boneCurrency.js';
import {drawSkeleton,infantry} from '../classic/src/enemies.js';
import {drawReaction,drawDamage,drawHealth} from './hitReaction.js';
import {items} from './weapons/catalog.js';
import {ink,iconURL,healingFlask} from './art/pixels.js';
import {createPaths} from './paths.js';
import {createUpgradeWheel} from './upgrades.js';
import {updateBar} from './talentBar.js';
import {drawTrail,drawDarkness,drawShift,drawMagic,drawNight,drawMist} from './arenaEffects.js';
import {heroSubclasses,heroSchools} from './heroTree.js';
import {canLearn} from './darkTalents.js';
import {intercept,bowSpeed,veilCooldown,hasTalent,learnable,talentById,allTalents,talents as darkTalents} from './darkTalents.js';
import {buildArena,drawGates,drawFires,worldScale} from './arena.js';
import {drawPlayer,player} from './player.js';
import {storage} from './settings.js';
import {advance,reconcile} from './networkMovement.js';
import {drawBow,drawBowCharge} from './weapons/visuals/bow.js';
import {drawWeapon as drawArcher} from './allies.js';
import {drawArrow} from './weapons/visuals/arrow.js';
import {drawMagicBolt,drawCastingOrb} from './magicProjectiles.js';
import {syncArrows,arrowTip} from './arrowMotion.js';
import {createImpacts} from './impacts.js';
import {drawCharge,minimumDraw,bowRange} from './duel.js';
import {drawWalls,clearRange} from './cover.js';
import {rounds,roundRewardText} from './ffa.js';
import {drawSanctum,drawFountain,drawDrop,drawPickup,drawHeap} from './fountain.js';
import {dodgeRules} from './mobility.js';
import {sfx} from './audio.js';
import {drawSkills,skills} from './progression/skills.js';

const $=id=>document.getElementById(id);
const canvas=$('field'),c=canvas.getContext('2d'),map=buildArena(true);
const keys=new Set(),actors=new Map(),colors=['#ffcf79','#84eaff','#a6ff9c','#ff9ac7'];
const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
let movementTime=performance.now();
const pending=[],outgoing=[];
let ws,room,stick,sequence=0,lastSent=0,previous=0;
let aim=0,aimTouch=null,rollRequested=false,rollReady=0,shotReady=0,lastAim=0,sentAim=0;
let drawLocalStart=0,mouseDraw=false,spaceDraw=false;
const playable=()=>room?.round&&!room.prep&&!room.result&&player.hp>0;
$('ready').onclick=()=>send({type:room.stage==='upgrade'?'skip-upgrade':'ready',round:room.round});
$('training-cheats').hidden=true;
for(const [resource,id,label] of [
  ['talents','infinite-talents','Очки талантов'],
  ['bones','infinite-bones','Кости']
]){
  $(id).onclick=()=>send({type:'training-toggle',resource,round:room.round});
  $(id).dataset.label=label;
}
$('reopen').onclick=openTalentWheel;
$('talent-bar').onclick=e=>{
  const control=e.target.closest('[data-control]')?.dataset.control;
  if(!playable())return;
  if(control==='roll')requestRoll();
  else if(control)$(control).click();
};
$('blind').onclick=()=>{if(playable())send({type:'blind',round:room.round})};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function duelScore(m){
  if(room.solo||room.ffa||m.players.length!==2||!m.round)return;
  const mine=m.players.find(p=>p.id===room.id);
  const other=m.players.find(p=>p.id!==room.id);
  const wins=p=>m.wins[p.id];
  return {name:other.name,text:`${wins(mine)} : ${wins(other)}`};
}
function updateStage(m,self){
  const previousStage=room.stage;
  room.stage=m.stage;
  if(previousStage!==m.stage&&m.stage!=='upgrade'){
    if(wheel.open)wheel.toggle();
    if(paths.open)paths.close();
    for(const panel of [$('upgrades'),$('paths')])delete panel.dataset.timer;
  }
  if(m.stage==='upgrade'&&previousStage!=='upgrade'&&!bag.open)openTalentWheel();
  const fighting=!!m.round&&!m.stage&&!m.result;
  $('drop-clock').hidden=!fighting;
  if(fighting){
    const label=`Фонтан: ${m.dropSeconds?m.dropSeconds+' с':'нет места'} · ◆ ${self.infiniteTalents?'∞':self.xp}`;
    if($('drop-clock').textContent!==label)$('drop-clock').textContent=label;
  }
  updateBar($('talent-bar'),self,m,fighting);
  room.vision=m.vision;
  room.night=m.result?0:m.night;
  room.blind=m.blind&&!m.result?m.blind:0;
  if(room.blind)$('overview').setAttribute('aria-pressed','false');
  $('blind').hidden=!hasTalent(self,'blind')||!!m.prep||!!m.result;
  $('blind').disabled=!!(self.blindArmed||m.blindWait);
  if(!$('blind').hidden){
    const label=self.blindArmed?'Где я??? · Заряжено':m.blindWait?`Где я??? · ${m.blindWait} с`:'Где я??? · C';
    if($('blind').textContent!==label)$('blind').textContent=label;
  }
  const key=[m.round,m.stage,m.prep,m.readyCount,m.ready,m.players.length].join('/');
  if(room.stageKey===key)return;
  room.stageKey=key;
  if(!m.stage){delete $('hud').dataset.stage;return}
  $('hud').dataset.stage=m.stage;
  $('reopen').hidden=m.stage!=='upgrade';
  const heading=$('round-heading'),score=$('duel-score'),duel=duelScore(m);
  heading.hidden=m.stage==='upgrade';
  heading.textContent=`Раунд ${m.round} из ${m.roundLimit}${m.round>4?' · Дополнительный':''}`;
  score.hidden=!duel||m.stage!=='ready';
  if(!score.hidden){
    score.firstElementChild.textContent='Вы';
    score.querySelector('b').textContent=duel.text;
    score.lastElementChild.textContent=duel.name;
  }
  const skip=room.solo&&m.stage==='upgrade';
  $('ready').hidden=m.stage!=='ready'&&!skip;
  $('ready').disabled=!skip&&!!m.ready;
  $('ready').textContent=skip?'Пропустить · W':m.ready?`Готовы ${m.readyCount}/${m.players.length}`:'Готов · W';
  const count=$('countdown');
  if(m.stage==='count'){
    count.textContent=m.prep;
    count.getAnimations().forEach(a=>a.cancel());
    if(!reduced.matches)count.animate([{transform:'scale(1.09)',opacity:.8},{transform:'scale(1)',opacity:1}],{duration:180,easing:'ease-out'});
  }
  if(m.stage==='upgrade'){
    count.textContent=`До отсчёта: ${m.prep} с`;
    for(const panel of [$('upgrades'),$('paths')])panel.dataset.timer=`${m.prep} с${skip?' · W пропустить':''}`;
  }else if(m.stage==='ready'){
    count.textContent=m.ready?'Ждём остальных игроков':`После готовности — 10 с на ${self.subclass?'таланты':'выбор класса'}`;
  }
}
let hero,pendingSubclass;
const paths=createPaths($('paths'),(branch,id)=>send({type:'learn',branch,id,round:room.round}),()=>wheel.resume());
$('paths').addEventListener('close',()=>{
  if(player.shift?.wait)Object.assign(player.shift,{wait:false,start:performance.now()});
});
const schoolOf=id=>heroSchools.find(s=>s===id||heroSubclasses[s]===id);
const unlocked=id=>!!schoolOf(id)&&(!hero.branch||hero.branch===schoolOf(id));
const wheel=createUpgradeWheel($('upgrades'),{
  get points(){return hero.infiniteTalents?'∞':hero.xp},
  unlocked,populated:()=>true,
  studied:id=>id===hero.branch||id===hero.subclass,
  availableCount:id=>unlocked(id)?allTalents.filter(t=>canLearn(hero,schoolOf(id),t.id)).length:0,
  requirement:id=>!schoolOf(id)?'Пока закрыто':!unlocked(id)?'Класс уже выбран':
    !hero.branch&&!heroSchools.includes(id)?'Выбор до конца матча':''
},{
  onSubclass(branch,subclass){
    if(pendingSubclass||!unlocked(subclass))return;
    if(hero.subclass){wheel.toggle();paths.show();return}
    pendingSubclass=subclass;
    send({type:'subclass',branch,subclass,round:room.round});
  }
});
$('finish-training').onclick=()=>send({type:'finish-training',round:room.round});
$('summon').onclick=()=>{
  if(!playable())return;
  if(hasTalent(player,'squad'))send({type:'squad',round:room.round});
  else if(hasTalent(player,'sentinels'))send({type:'sentinels',round:room.round});
  else if(hasTalent(player,'ward'))send({type:'ward',round:room.round});
};
// Кнопки активных талантов: T — атакующий талант, V — «Тёмная нова».
const castButton=document.createElement('button');
castButton.id='cast';castButton.hidden=true;
const ultimateButton=document.createElement('button');
ultimateButton.id='ultimate';ultimateButton.hidden=true;
$('roll').before(castButton,ultimateButton);
castButton.onclick=()=>{
  if(!playable())return;
  if(hasTalent(player,'volley'))send({type:'volley',round:room.round,angle:aim});
  else if(hasTalent(player,'orb'))send({type:'orb',round:room.round,angle:aim});
};
ultimateButton.onclick=()=>{
  if(!playable())return;
  const type=hasTalent(player,'night')?'night':'nova';
  if(hasTalent(player,type))send({type,round:room.round});
};
let noticeTimer;
function notify(text){
  $('notice').textContent=text;$('notice').hidden=false;clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('notice').hidden=true,2200);
}
const bag=$('inventory');
const bowIcon=iconURL(ctx=>{
  ctx.translate(32,32);ctx.rotate(-Math.PI/4);ctx.scale(.77,.77);
  ctx.translate(-19,0);drawBow(ctx,items.bow,null);
});
const magicIcon=iconURL(ctx=>drawMagicBolt(ctx,{x:32,y:32,angle:0,charge:1,orbStyle:1},0));
$('bag-icon').innerHTML=`<img alt="" src="${bowIcon}"><span>${items.bow.name}</span>`;
$('bag-heal').querySelector('img').src=iconURL(ctx=>healingFlask(ctx,10,6));
$('bones').querySelector('.bone-icon').src=boneIconUrl;
$('bag-drop').querySelector('img').src=boneIconUrl;
$('bag-icon').title=`Экипирован · Урон ${items.bow.damage.join('–')} · натяжение ${items.bow.duration} с · дальность ${bowRange(minimumDraw)}–${bowRange(1)}`;
function updateWeaponUI(p){
  const mage=!room?.ffa&&p?.arenaMode&&p.branch==='mage';
  if($('shoot').dataset.magic===String(mage))return;
  $('shoot').dataset.magic=String(mage);
  const name=mage?'Тёмный сгусток':items.bow.name;
  const icon=mage?magicIcon:bowIcon;
  $('shoot').textContent=mage?'Сгусток':'Лук';
  $('weapon-help').textContent=mage?'удерживай ЛКМ / пробел — накопить сгусток':'удерживай ЛКМ / пробел — натянуть лук';
  if($('bag-icon').querySelector('span')?.textContent!==name){
    $('bag-icon').innerHTML=`<img alt="" src="${icon}"><span>${name}</span>`;
    $('bag-icon').title=mage?'Магический сгусток · Тёмная магия':`Экипирован · Урон ${items.bow.damage.join('–')} · натяжение ${items.bow.duration} с · дальность ${bowRange(minimumDraw)}–${bowRange(1)}`;
  }
}
const slots=bag.querySelectorAll('.slot');
slots.forEach((button,i)=>{
  const angle=i*2*Math.PI/slots.length-Math.PI/2;
  button.style.left=`${50+36*Math.cos(angle)}%`;
  button.style.top=`${50+36*Math.sin(angle)}%`;
});
bag.onclick=e=>{if(e.target===bag)bag.close()};
$('bag-icon').onclick=()=>bag.close();
$('inventory-button').onclick=()=>{
  if(!room?.round||room.result||room.stage)return;
  resetInput();
  if(wheel.open)wheel.toggle();
  if(paths.open)paths.close();
  bag.showModal();
};
$('bag-close').onclick=()=>bag.close();
$('bag-drop').onclick=()=>{$('bones').click();bag.close()};
$('bag-heal').onclick=()=>{$('heal').click();bag.close()};
function refreshBag(hp,maxHp,bones,healed){
  $('bag-hp').textContent=`Здоровье: ${hp}/${maxHp}`;
  $('bag-count').textContent=`Кости: ${bones===Infinity?'∞':bones}`;
  $('bag-hint').textContent=healed?'Лечение использовано':'Лечение: 3 кости · раз за раунд';
  $('bag-drop').disabled=$('bones').disabled;
  $('bag-heal').disabled=$('heal').disabled;
}
function closeTalents(){
  pendingSubclass=null;
  bag.close();
  wheel.reset();
  paths.reset();
}
function resetRound(){
  $('reopen').hidden=$('round-heading').hidden=$('duel-score').hidden=true;
  $('notice').hidden=true;
  delete $('hud').dataset.stage;
  $('talent-bar').hidden=$('drop-clock').hidden=$('blind').hidden=true;
  for(const panel of [$('upgrades'),$('paths')])delete panel.dataset.timer;
  if(!room?.ffa)keys.clear();
  delete player.shift;
  $('overview').setAttribute('aria-pressed','false');
  pending.length=outgoing.length=sequence=lastSent=0;
  actors.clear();
  resetInput();
  rollReady=shotReady=0;
  drawLocalStart=0;
  $('result').hidden=true;
  $('prep').hidden=true;
}
$('nick').value=storage.read('arena-nick','');
function send(data){
  if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));
}
function menu(){
  closeTalents();
  keys.clear();
  room=null;
  resetRound();
  $('hud').hidden=true;
  $('lobby').hidden=false;
}
function enter(type,code){
  const name=$('nick').value.trim();
  if(!name){
    $('error').textContent='Введите имя игрока';
    $('nick').focus();
    return;
  }
  storage.write('arena-nick',name);
  sfx.unlock();
  $('error').textContent='';
  const mode=$('mode').value;
  send({type,name,code,title:$('title').value.trim(),solo:mode==='solo',
    ffa:mode==='ffa3'||mode==='ffa4',capacity:mode==='duel'?2:mode==='ffa3'?3:4});
}
$('mode').onchange=()=>{
  const solo=$('mode').value==='solo';
  $('title-label').hidden=solo;
  $('create').querySelector('button').textContent=solo?'Начать тренировку':'Создать комнату';
};
$('mode').onchange();
$('create').onsubmit=e=>{e.preventDefault();enter('create')};
$('join').onsubmit=e=>{e.preventDefault();enter('join',$('code').value.trim().toUpperCase())};
function leaveMatch(){
  if(room?.capacity===2&&room.round&&!room.result?.final&&
    !confirm('Выйти из дуэли? Матч завершится для обоих игроков.'))return;
  send({type:'leave'});
}
$('leave').onclick=leaveMatch;
$('overview').onclick=()=>{
  if(!room||room.prep||room.blind)return;
  const button=$('overview');
  button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')!=='true');
};
$('invite').onclick=async()=>{
  const code=room.code;
  try{
    await navigator.clipboard.writeText(code);
    $('invite').textContent='Скопировано';
    setTimeout(()=>{if(room?.code===code)$('invite').textContent=`Код: ${code}`},1300);
  }catch{prompt('Код комнаты',code)}
};
function showList({list,capacity}){
  $('count').textContent=list.length;
  $('list').replaceChildren(...list.map(r=>{
    const row=document.createElement('div');
    row.className='row';
    const title=document.createElement('strong'),count=document.createElement('span'),button=document.createElement('button');
    title.textContent=(r.ffa?'FFA · ':r.capacity===2?'1 на 1 · ':'')+r.title;
    const limit=r.capacity??capacity;
    count.textContent=`${r.count}/${limit}`;
    button.disabled=r.count>=limit;
    button.textContent=button.disabled?'Занято':'Войти';
    button.onclick=()=>enter('join',r.code);
    row.append(title,count,button);
    return row;
  }));
}
function receive(m){
  if(m.type==='talents'&&m.error)pendingSubclass=null;
  if(m.type==='notice'||m.type==='talents'&&m.error)notify(m.text||m.error);
  if(m.type==='list')showList(m);
  if(m.type==='error')$('error').textContent=m.text;
  if(m.type==='left')menu();
  if(m.type==='joined'){
    room=m;
    $('hud').classList.toggle('arena-mode',!m.ffa);
    room.trail=[];
    document.activeElement?.blur();
    $('lobby').hidden=true;
    $('hud').hidden=false;
    $('room').textContent=m.solo?'Соло с копией':m.title;
    $('invite').hidden=!!m.solo;
    $('size').hidden=!!m.solo;
    $('invite').textContent=`Код: ${m.code}`;
    $('size').textContent='';
  }
  if(m.type==='state'&&room){
    if(room.round!==m.round||!room.arrows){
      resetRound();
      room.round=m.round;
      room.arrows=new Map();
      room.effects=createImpacts();
      room.pickups=[];
      aim=sentAim=m.players.find(p=>p.id===room.id).aim;
    }
    syncArrows(room.arrows,m.arrows,performance.now());
    for(const hit of m.impacts??[])room.effects.add(hit,performance.now());
    if(m.result&&!room.result){
      closeTalents();
      resetInput();
    }
    room.result=m.result;
    $('hud').classList.toggle('intermission',!room.ffa&&(!m.round||!!m.result));
    room.piles=m.piles;room.bows=m.bows;room.clouds=m.clouds;room.novas=m.novas??[];
    const self=m.players.find(p=>p.id===room.id);
    $('training-cheats').hidden=!room.solo||m.stage!=='ready';
    for(const [id,value] of [['infinite-talents',self.infiniteTalents],['infinite-bones',self.infiniteBones]]){
      $(id).setAttribute('aria-pressed',String(!!value));
      $(id).textContent=`∞ ${$(id).dataset.label}: ${value?'вкл':'выкл'}`;
    }
    for(const q of m.marks??[])room.trail.push({...q,born:performance.now()-q.age});
    const {bones,hp,maxHp,healed,xp,level,squadWait}=self,talentList=self.talents??[];
    updateWeaponUI(self);
    const waits=self.waits??{};
    const readyToLearn=xp>0&&learnable(self);
    const changed=hero?.subclass!==self.subclass||hero?.xp!==xp||hero?.infiniteTalents!==self.infiniteTalents;
    hero=self;
    paths.sync(self);
    if(pendingSubclass&&self.subclass===pendingSubclass){
      pendingSubclass=null;
      if(room.ffa)sfx.unlockSound();
      if(wheel.open){wheel.toggle();paths.show(true)}
    }else if(changed)wheel.refresh();
    $('finish-training').hidden=!room.solo||!!m.skeleton||!!m.result||!!m.prep;
    const rTalent=['squad','ward','sentinels'].find(id=>hasTalent(self,id));
    const rWait=rTalent==='squad'?squadWait:waits[rTalent]||0;
    $('summon').hidden=!rTalent||!!m.prep||!!m.result;
    $('summon').disabled=!!rWait||!hp;
    $('summon').textContent=rTalent==='squad'?(rWait?`Отряд · ${rWait} с`:'Мой отряд рядом · R'):
      rTalent?`${talentById(rTalent).name} · ${rWait?rWait+' с':'R'}`:'';
    const castTalent=hasTalent(self,'volley')?'volley':hasTalent(self,'orb')?'orb':null;
    const castWait=castTalent?waits[castTalent]||0:0;
    castButton.hidden=!castTalent||!!m.prep||!!m.result;
    castButton.disabled=!castTalent||!!castWait||!hp;
    castButton.textContent=castTalent==='volley'?(castWait?`Залп теней · ${castWait} с`:'Залп теней · T'):
      castTalent==='orb'?(castWait?`Шар тьмы · ${castWait} с`:'Шар тьмы · T'):'';
    const ultTalent=['nova','night'].find(id=>hasTalent(self,id));
    const ultWait=waits[ultTalent]||0;
    ultimateButton.hidden=!ultTalent||!!m.prep||!!m.result;
    ultimateButton.disabled=!ultTalent||!!ultWait||!hp;
    ultimateButton.textContent=ultTalent?`${talentById(ultTalent).name} · ${ultWait?ultWait+' с':'V'}`:'';
    const evade=hasTalent(self,'veil')?`И след пропал${self.dodgeCooldown>0?' · '+Math.ceil(self.dodgeCooldown)+' с':''}`:hasTalent(self,'pulse')?'Темный уворот':'Кувырок';
    $('roll').textContent=$('evade-name').textContent=evade;
    const prep=m.result?0:m.prep,talentKey=talentList.join(',');
    if(!room.ffa){
      room.prep=prep;room.xp=xp;room.talentKey=talentKey;
      $('prep').hidden=!m.stage;
      updateStage(m,self);
    }else if(room.prep!==prep||room.xp!==xp||room.talentKey!==talentKey){
      room.prep=prep;room.xp=xp;room.talentKey=talentKey;
      $('prep').hidden=!prep;
      $('ready').hidden=!room.solo;
      $('countdown').textContent=`Раунд ${m.round}/${rounds} · ${prep} с · ${readyToLearn?'Выбери талант на E':'Подготовка'}`;
    }
    room.snapshot=performance.now();
    const bonus=m.pickups?.filter(p=>p.id===room.id&&p.bonus).length;
    if(bonus){
      room.bonusUntil=room.snapshot+950;
      notify(`+${bonus} ◆ · Прокачка между раундами`);
    }
    $('drop-clock').classList.toggle('gained',room.bonusUntil>room.snapshot);
    for(const pickup of m.pickups??[]){
      room.pickups.push({...pickup,start:room.snapshot});
      if(pickup.id===room.id)sfx.bonePickup();
    }
    if(!hp&&player.hp){closeTalents();resetInput()}
    $('heal').disabled=!hp||!!m.result||(!self.infiniteBones&&bones<3)||hp>=maxHp||!!healed;
    $('bones').querySelector('span').textContent=`Кости: ${self.infiniteBones?'∞':bones} · Бросить G`;
    $('bones').disabled=!hp||(!bones&&!self.infiniteBones)||!!m.result;
    refreshBag(hp,maxHp,self.infiniteBones?Infinity:bones,healed);
    $('result').hidden=!!m.round&&!m.result;
    const duel=duelScore(m);
    if(!m.round){
      const waiting=room.capacity===2?`Ждём соперника\nКод комнаты: ${room.code}\nОтправь код другу`:
        `Ожидаем игроков ${m.players.length}/${room.ffa?room.capacity:2}\n${m.roundLimit} раунда`;
      if($('result').textContent!==waiting)$('result').textContent=waiting;
    }else if(room.ffa&&m.result){
      const title=m.result.final?'Матч завершён':`Раунд ${m.round} завершён`;
      const rows=m.result.scores.map(s=>`${s.name}${s.id===room.id?' (вы)':''}  ·  ${s.dealt}`).join('\n');
      const next=m.result.final?'':'\nСледующий раунд через '+m.result.seconds+' с';
      const text=`${title} · ${roundRewardText(m.round)}\nСуммарный урон\n${rows}${next}`;
      if($('result').textContent!==text)$('result').textContent=text;
    }else if(m.result){
      const title=m.result.loser===room.id?'Поражение':m.result.winner===room.id?'Победа!':'Раунд завершён';
      const scores=duel?`Вы  ${duel.text}  ${duel.name}`:m.result.scores?.map(s=>`${s.name} · ${s.wins}`).join('\n')||'';
      const reward=m.round<=3?' · '+roundRewardText(m.round):'';
      const end=duel&&m.result.champion?(m.result.champion.id===room.id?'Вы выиграли матч!':'Матч проигран'):
        m.result.champion?`Победитель матча: ${m.result.champion.name}`:'Матч завершён';
      const text=m.result.final?`${end}\n${scores||m.result.text}`:
        `Раунд ${m.round} · ${title}\n${scores||m.result.text}${m.result.extended?'\nНичья · ещё два раунда':''}\nПодготовка через ${m.result.seconds} с${reward}`;
      if($('result').textContent!==text)$('result').textContent=text;
    }
    const size=room.ffa&&m.round?`FFA ${m.round}/${rounds} · в живых: ${m.players.filter(p=>p.hp).length}${hp?'':' · наблюдение'}`:m.round?`Раунд ${m.round}/${m.roundLimit}`:`${m.players.length}/${room.capacity}`;
    const status=duel?`${size} · Вы ${duel.text} ${duel.name}`:size;
    if($('size').textContent!==status)$('size').textContent=status;
    const bodies=m.players.filter(p=>!p.concealed);
    if(m.copy)bodies.push(m.copy);
    if(m.skeleton)bodies.push(m.skeleton);
    for(const id of actors.keys())if(!bodies.some(p=>p.id===id))actors.delete(id);
    for(const p of bodies){
      if(!actors.has(p.id)){
        const actor=p.id===room.id?player:{speed:186,hurtFlash:0};
        actors.set(p.id,Object.assign(actor,p,{walk:0,vx:0,vy:0,reaction:null,reborn:null}));
      }
      const actor=actors.get(p.id);
      if(actor.hp>p.hp){
        actor.hurtFlash=.16;
        const hit=m.impacts?.find(h=>h.targetId===p.id);
        if(hit){
          actor.reaction={...hit,start:performance.now(),before:actor.hp};
          if(actor!==player){
            if(p.skeleton)sfx.skeletonHit(p.x,p.y,player);
            else sfx.dummyHit(p.x,p.y,player);
          }
          sfx.splat(p.x,p.y,player,p.hp<=0);
        }
        if(actor.hp>0&&p.hp<=0&&p.skeleton)sfx.skeletonDies(p.x,p.y,player);
        if(actor===player)sfx.heroHurt();
      }
      if(!actor.hp&&p.hp){
        actor.reaction=null;
        actor.reborn=performance.now();
      }
      actor.hp=p.hp;
      if(p.arenaMode&&p.level>actor.level&&!reduced.matches){
        actor.shift={start:performance.now(),from:actor.level,wait:p.id===room.id&&paths.open};
      }
  actor.branch=p.branch;actor.level=p.level;actor.talents=p.talents;actor.invisible=p.invisible;
  actor.arenaMode=p.arenaMode;actor.subclass=p.subclass;
      actor.squadWait=p.squadWait;
      actor.waits=p.waits||{};
      actor.warded=p.warded===true;
      actor.hexed=p.hexed===true;
      if(p.skeleton)sfx.updateSkeleton(m.dt||1/30,actor,player);
      actor.maxHp=p.maxHp;
      actor.speed=p.speed||186;
      actor.damageBonus=p.damageBonus||0;
      actor.armor=p.armor||0;
      actor.crit=p.crit||0;
      actor.fury=p.fury||0;
      actor.pierce=p.pierce||0;
      actor.haste=p.haste||0;
      actor.dodgeBonus=p.dodgeBonus||0;
      actor.archerCount=p.archerCount||0;
      actor.skills=new Map(p.skills||[]);
      actor.traits=p.traits||{};
      actor.skillFlashes=p.skillFlashes||[];
      actor.burning=new Map((p.burning||[]).map(([id,flame])=>[actors.get(id),flame]).filter(([target])=>target));
      actor.spirits=p.spirits||[];
      actor.guards=p.guards||[];
      actor.still=p.still||0;
      actor.shieldTime=p.shieldTime||0;
      actor.summonTime=p.summonTime||0;
      actor.dodgeCooldown=p.dodgeCooldown||0;
      actor.drawCharge=p.drawCharge||0;
      if(actor===player&&p.recovery>0){
        shotReady=performance.now()+p.recovery;
        drawLocalStart=0;
      }
      actor.target=p;
      actor.nightUntil=p.nightUntil?room.snapshot+p.nightUntil-m.serverTime:0;
      actor.slowUntil=p.slowUntil?room.snapshot+p.slowUntil-m.serverTime:0;
      // Other players' dodges are hidden: draw them normally while the server still skips damage.
      if(actor!==player)actor.dodge=null;
      if(p.id===room.id)reconcile(player,p,pending);
    }
  }
}
function openTalentWheel(){
  if(!room?.round||room.result||(!room.ffa&&room.stage!=='upgrade')||!hero?.hp||bag.open)return;
  resetInput();
  if(paths.open){paths.close();return}
  if(hero.arenaMode&&hero.subclass){paths.show();return}
  wheel.toggle();
}
function connected(on){
  $('status').textContent=on?'● В сети':'Подключение…';
  $('status').classList.toggle('online',on);
  for(const b of document.querySelectorAll('form button'))b.disabled=!on;
}
async function connectionError(){
  try{
    const res=await fetch('/healthz',{cache:'no-store',signal:AbortSignal.timeout(5000)});
    if(res.ok&&res.headers.get('content-type')?.includes('application/json')&&
        (await res.json()).service==='arena-rooms')
      return 'Сервер отвечает, но WebSocket /rooms недоступен. Проверьте настройки хостинга.';
    if(res.ok||res.status===404)
      return 'Сервер комнат не найден. Для игры нужен Node.js Web Service с командой npm start.';
    return `Сервер временно недоступен (HTTP ${res.status}). Попробуйте позже.`;
  }catch{
    return 'Сервер не отвечает. Проверьте соединение и повторите попытку.';
  }
}
function connect(attempt=1){
  $('retry').hidden=true;
  $('error').textContent='';
  connected(false);
  if(!['http:','https:'].includes(location.protocol)){
    $('status').textContent='Нет связи';
    $('error').textContent='Откройте игру по адресу сервера, а не из файла.';
    return;
  }
  const socket=ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/rooms`);
  const timer=setTimeout(()=>socket.close(),20000);
  socket.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.type==='list'){
      clearTimeout(timer);
      connected(true);
      attempt=0;
    }
    receive(m);
  };
  socket.onclose=async()=>{
    clearTimeout(timer);
    menu();
    connected(false);
    showList({list:[]});
    if(attempt<3){
      $('error').textContent=`Нет связи. Повторное подключение (${attempt+1}/3)…`;
      setTimeout(()=>connect(attempt+1),2500);
      return;
    }
    $('status').textContent='Нет связи';
    $('error').textContent=await connectionError();
    $('retry').hidden=false;
  };
}
$('retry').onclick=()=>connect();
connect();

function resetInput(){
  movementTime=performance.now();
  spaceDraw=false;
  mouseDraw=false;
  stick=null;
  aimTouch=null;
  rollRequested=false;
  if(drawLocalStart)cancelBowDraw();
  if(room&&outgoing.length)flush(performance.now());
}
function loseFocus(){
  keys.clear();
  resetInput();
}
window.addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()});
// Integrate the previous direction before changing it, even between two frames.
function sampleMovement(){
  const now=performance.now();
  const dt=Math.min(.1,(now-movementTime)/1000);
  movementTime=now;
  if(dt>0&&playable()&&actors.has(room.id))input(now,dt);
}
$('bones').onclick=()=>{if(room)send({type:'drop',round:room.round,angle:aim})};
$('heal').onclick=()=>{if(room)send({type:'heal',round:room.round})};
window.addEventListener('keydown',e=>{
  if(!room)return;
  if(room.stage&&e.code!=='Escape'){
    if(room.stage==='upgrade'&&e.code==='KeyE'&&!e.repeat)openTalentWheel();
    if(e.code==='KeyW'&&!$('ready').hidden&&!e.repeat)$('ready').click();
    return;
  }
  if(room.solo&&e.code==='KeyI'&&!e.repeat){
    e.preventDefault();
    $('infinite-talents').click();
    return;
  }
  if(movementKeys.has(e.code)){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(!wheel.open&&!bag.open)e.preventDefault();
    if(!keys.has(e.code)){
      sampleMovement();
      keys.add(e.code);
    }
    return;
  }
  if(e.defaultPrevented)return;
  if(room.prep&&!['Escape','KeyE'].includes(e.code))return;
  if(e.code==='KeyQ'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    e.preventDefault();
    if(bag.open)bag.close();
    else $('inventory-button').click();
    return;
  }
  if(bag.open)return;
  if(e.code==='KeyG'&&!e.repeat&&!wheel.open&&!paths.open)$('bones').click();
  if(e.code==='KeyE'&&!e.repeat){
    e.preventDefault();
    openTalentWheel();
    return;
  }
  if(wheel.open||paths.open)return;
  if(e.code==='KeyC'&&!e.repeat&&!$('blind').hidden)$('blind').click();
  if(e.code==='KeyR'&&!e.repeat&&!$('summon').hidden)$('summon').click();
  if(e.code==='KeyT'&&!e.repeat&&!castButton.hidden)castButton.click();
  if(e.code==='KeyV'&&!e.repeat&&!ultimateButton.hidden)ultimateButton.click();
  if(e.code==='KeyM'&&!e.repeat)$('overview').click();
  if(e.code==='Escape'&&!e.repeat)leaveMatch();
  if(e.code==='Space'){
    e.preventDefault();
    if(!e.repeat&&playable()){spaceDraw=true;beginBowDraw()}
  }
  if(!e.repeat&&['ShiftLeft','ShiftRight','KeyF'].includes(e.code))requestRoll();
});
window.addEventListener('keyup',e=>{
  if(keys.has(e.code)){
    sampleMovement();
    keys.delete(e.code);
  }
  if(e.code==='Space'&&spaceDraw){spaceDraw=false;shoot()}
});
canvas.onpointerdown=e=>{
  if(!playable())return;
  if(e.pointerType==='mouse'){
    aim=Math.atan2(e.clientY-innerHeight/2,e.clientX-innerWidth/2);
    if(e.button===0){mouseDraw=true;canvas.setPointerCapture(e.pointerId);beginBowDraw()}
    return;
  }
  if(stick)return;
  canvas.setPointerCapture(e.pointerId);
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
};
canvas.onpointermove=e=>{
  if(room&&e.pointerType==='mouse')aim=Math.atan2(e.clientY-innerHeight/2,e.clientX-innerWidth/2);
  if(stick?.id!==e.pointerId)return;
  const x=e.clientX-stick.x,y=e.clientY-stick.y,n=Math.max(42,Math.hypot(x,y));
  stick.dx=x/n;stick.dy=y/n;
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.pointerType==='mouse'&&mouseDraw){
    mouseDraw=false;
    if(e.type==='pointerup')shoot();
    else cancelBowDraw();
  }
  if(stick?.id===e.pointerId){
    sampleMovement();
    stick=null;
  }
};
const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
function requestRoll(){
  if(playable()&&performance.now()>=rollReady){
    if(hasTalent(player,'veil')){
      cancelBowDraw();
      rollReady=performance.now()+veilCooldown;
      send({type:'veil',round:room.round});
      return;
    }
    rollRequested=true;
    cancelBowDraw();
  }
}
function beginBowDraw(){
  const now=performance.now();
  if(!playable()||rollRequested||player.dodge||drawLocalStart||now<shotReady)return false;
  if(outgoing.length)flush(now);
  drawLocalStart=now;
  send({type:'draw',round:room.round,angle:aim});
  return true;
}
function cancelBowDraw(){
  if(!drawLocalStart)return;
  drawLocalStart=0;
  send({type:'cancel-draw',round:room?.round});
}
function shoot(){
  const now=performance.now();
  if(spaceDraw||mouseDraw||aimTouch)return;
  if(!playable()||player.dodge||!drawLocalStart){cancelBowDraw();return}
  const charge=drawCharge(player,drawLocalStart,now);
  if(charge<minimumDraw){cancelBowDraw();return}
  if(outgoing.length)flush(now);
  send({type:'shoot',round:room.round,angle:aim});
  drawLocalStart=0;
  sfx.shoot();
}
$('roll').onpointerdown=requestRoll;
$('shoot').onpointerdown=e=>{
  if(aimTouch||!playable())return;
  $('shoot').setPointerCapture(e.pointerId);
  aimTouch={id:e.pointerId,x:e.clientX,y:e.clientY};
  let nearest=Infinity;
  for(const p of actors.values()){
    if(p===player||!p.hp)continue;
    const dx=p.x-player.x,dy=p.y-player.y,d=Math.hypot(dx,dy);
    if(d<nearest){nearest=d;aim=Math.atan2(dy,dx)}
  }
  beginBowDraw();
};
$('shoot').onpointermove=e=>{
  if(aimTouch?.id!==e.pointerId)return;
  const dx=e.clientX-aimTouch.x,dy=e.clientY-aimTouch.y;
  if(Math.hypot(dx,dy)>8)aim=Math.atan2(dy,dx);
};
$('shoot').onpointerup=e=>{
  if(aimTouch?.id===e.pointerId){aimTouch=null;shoot()}
};
$('shoot').onpointercancel=()=>{aimTouch=null;cancelBowDraw()};
$('shoot').onlostpointercapture=()=>{if(aimTouch){aimTouch=null;cancelBowDraw()}};
function flush(now){
  send({type:'move',round:room.round,inputs:outgoing});
  outgoing.length=0;
  lastSent=now;
}
function input(now,dt){
  if(hero?.afraid){rollRequested=false;if(outgoing.length)flush(now);return}
  const keyboard=keys.size>0&&!wheel.open&&!paths.open&&!bag.open;
  let x=keyboard?pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'):(stick?.dx??0);
  let y=keyboard?pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'):(stick?.dy??0);
  if(aim!==sentAim&&now-lastAim>=125){
    send({type:'aim',angle:aim,round:room.round});
    lastAim=now;sentAim=aim;
  }
  const roll=rollRequested&&now>=rollReady&&!player.dodge;
  if(roll&&Math.hypot(x,y)<.05){x=Math.cos(aim);y=Math.sin(aim)}
  const oldX=player.x,oldY=player.y;
  if((x||y||player.dodge)&&dt>0&&pending.length<480){
    const ms=dt*1000;
    if(roll){
      rollRequested=false;
      rollReady=now+dodgeRules.cooldown*(1-player.dodgeBonus/100)*1000;
      sfx.dodge();
    }
    const rolling=roll||!!player.dodge;
    advance(player,x,y,ms,roll);
    const last=outgoing.at(-1);
    if(!rolling&&last&&!last.rolling&&last.x===x&&last.y===y&&last.ms+ms<=100){
      last.ms+=ms;
    }else{
      const command={seq:++sequence,x,y,ms,roll,rolling};
      pending.push(command);
      outgoing.push(command);
    }
  }
  if(outgoing.length&&(roll||now-lastSent>=33||outgoing.length===8))flush(now);
  if((spaceDraw||mouseDraw||aimTouch)&&!drawLocalStart)beginBowDraw();
  player.vx=(player.x-oldX)/(dt||1);
  player.vy=(player.y-oldY)/(dt||1);
  player.walk+=Math.hypot(player.x-oldX,player.y-oldY)*.085;
}
function resize(){
  const dpr=Math.min(2,devicePixelRatio);
  canvas.width=innerWidth*dpr;
  canvas.height=innerHeight*dpr;
  c.scale(dpr,dpr);
}
resize();
window.addEventListener('resize',resize);
function drawSkillSlots(c){
  const learned=darkTalents.filter(t=>hasTalent(player,t.id));
  for(const [i,x] of [-18,0,18].entries()){
    const id=learned[i]?.id,cooldown=id==='veil'?12:id==='squad'?15:0;
    const wait=id==='veil'?player.dodgeCooldown:id==='squad'?player.squadWait||0:0;
    c.save();c.translate(x,12);c.rotate(Math.PI/4);
    c.fillStyle=ink.k;c.fillRect(-6,-6,12,12);
    c.fillStyle=id?ink.u:ink.l;c.fillRect(-4,-4,8,8);
    c.fillStyle=ink.d;c.fillRect(-3,-3,6,6);
    if(id){
      c.fillStyle=ink.u;c.fillRect(-3,-3,6,6);
      if(cooldown)c.fillStyle='#121922c9',c.fillRect(-3,-3,6,6*Math.min(1,wait/cooldown));
    }
    c.restore();
  }
}
function frame(now){
  const dt=Math.min(.1,(now-previous)/1000);
  previous=now;
  sampleMovement();
  if(room){
    $('shoot').style.opacity=now<shotReady?'.45':'1';
    $('roll').style.opacity=now<rollReady?'.45':'1';
  }
  for(const p of actors.values()){
    p.hurtFlash=Math.max(0,p.hurtFlash-dt);
    if(p===player)continue;
    const t=p.target,k=1-Math.exp(-22*dt),x=(t.x-p.x)*k,y=(t.y-p.y)*k;
    p.x+=x;p.y+=y;p.facing=t.facing;
    p.vx=x/(dt||1);p.vy=y/(dt||1);
    p.walk+=Math.hypot(x,y)*.085;
  }
  c.fillStyle='#090d16';c.fillRect(0,0,innerWidth,innerHeight);
  c.save();
  c.translate(innerWidth/2,innerHeight/2);
  const overview=room&&!room.stage&&(room.prep||$('overview').getAttribute('aria-pressed')==='true');
  const panel=overview?(room.prep?$('prep').offsetHeight:60):0;
  const scale=overview?Math.max(.06,Math.min(innerWidth/2800,(innerHeight-115-panel)/2800)):
    room?Math.min(1.1,Math.max(.58,innerWidth/1350))/1.7:.64;
  c.scale(scale,scale);
  const camera=room?.ffa&&!player.hp&&!room.result?
    [...actors.values()].find(p=>p.hp)||player:player;
  if(overview)c.translate(0,(65-panel)/2/scale);
  else if(room)c.translate(-camera.x,-camera.y);
  c.save();
  c.scale(worldScale,worldScale);
  c.drawImage(map,-900,-900,1800,1800);
  drawGates(c);drawFires(c,now/1000);
  c.restore();
  room?.effects?.ground(c,now);
  if(room?.trail.length)drawTrail(c,room.trail,now,camera,scale);
  if(room){
    drawSanctum(c,now/1000);
    drawWalls(c);
    drawFountain(c,now/1000);
    if(room.stage){
      c.restore();
      c.fillStyle='#05091370';
      c.fillRect(0,0,innerWidth,innerHeight);
      c.save();
      c.translate(innerWidth/2,innerHeight*(room.stage==='upgrade'?.32:.42));
      const zoom=Math.min(2,innerHeight/350);
      c.scale(zoom,zoom);
      c.translate(-player.x,-player.y);
      drawPlayer(c,player);
      c.restore();
      requestAnimationFrame(frame);
      return;
    }
    if(overview)for(const p of actors.values()){
      if(p!==player&&p.target.night)continue;
      c.beginPath();c.arc(p.x,p.y,59+6*Math.sin(now/230),0,Math.PI*2);
      c.fillStyle=room.prep||p!==player?'#b91835b0':'#17865db0';c.fill();
      c.strokeStyle=room.prep||p!==player?'#ff8770':'#92ffbd';c.lineWidth=7;c.stroke();
    }
  }
  for(const pile of room?.piles??[]){
    if(pile.age!=null){
      drawDrop(c,pile,now/1000,(pile.age+now-room.snapshot)/1000);
      continue;
    }
    drawHeap(c,pile);
    c.fillStyle='#ffe8ae';c.font='bold 16px monospace';c.fillText('×'+pile.amount,pile.x+15,pile.y-10);
  }
  for(const cloud of room?.clouds??[]){
    const t=Math.min(1,(cloud.age+now-room.snapshot)/900);
    c.save();c.fillStyle='#fff';c.globalAlpha=(1-t)*.84;
    for(let i=0;i<32;i++){
      const a=i*2.4,r=(18+i%7*6)*(.5+1.3*t),s=12+(i%5)*4;
      c.fillRect(cloud.x+r*Math.cos(a)-s/2,cloud.y+r*Math.sin(a)-s/2-t*30,s,s);
    }
    c.restore();
  }
  for(const bow of room?.bows??[]){
    c.save();c.translate(bow.x,bow.y);c.rotate(bow.angle);
    c.shadowColor='#a0ddc5';c.shadowBlur=7;
      if(bow.magic)drawCastingOrb(c,bow.charge,now);
      else drawBow(c,items.bow,bow.charge);
      c.restore();
  }
  for(const p of [...actors.values()].sort((a,b)=>a.y-b.y)){
    if(p!==player&&p.target.night&&p.hp){drawMist(c,p,now);continue}
    if(!room.ffa)drawMagic(c,p,now-room.snapshot);
    const angle=p===player?aim:p.target.aim;
    if(!p.dodge)p.facing=Math.cos(angle)<0?-1:1;
    c.save();
    if(p.invisible)c.globalAlpha=.35;
    if(p.skeleton){
      const u=p.target,time=now/1000;
      drawSkeleton(c,{...p,type:infantry,pace:1,holding:u.holding,facing:u.facing,
        lastStrike:time-.28+u.strike,lunge:u.charge==null?null:{charge:u.charge}},time);
    }
    const pose=p.skeleton?null:drawReaction(c,p,now,drawPlayer);
    if(p.shift&&!p.shift.wait)drawShift(c,p,now);
    if(!p.skeleton&&!p.dodge&&p.hp){
      c.save();c.translate(p.x,p.y);
      if(p===player&&drawLocalStart){
        c.save();c.rotate(angle);
        const charge=drawCharge(p,drawLocalStart,now);
        const end=clearRange(p,angle,bowRange(charge));
        c.lineWidth=2;c.strokeStyle=charge<minimumDraw?'#d68070a6':'#f1dba8ac';c.setLineDash([8,10]);
        c.beginPath();c.moveTo(Math.min(50,end),0);c.lineTo(end,0);c.stroke();c.setLineDash([]);
        c.fillStyle=c.strokeStyle;c.fillRect(end-2,-6,3,12);
        c.restore();
      }
      if(pose)pose(c);
      c.rotate(angle);
      const charge=p===player?(drawLocalStart?drawCharge(p,drawLocalStart,now):0):p.drawCharge;
      const mage=!room.ffa&&p.arenaMode&&p.branch==='mage';
      if(mage)drawCastingOrb(c,charge,now);
      else drawBow(c,{id:'bow'},charge>0?charge:null);
      c.restore();
      if(charge&&!overview&&!mage)drawBowCharge(c,p,charge,minimumDraw,46);
    }
    c.restore();
    if(!p.hp||overview)continue;
    c.save();
    c.translate(p.x,p.y-48-(p===player?30:12)/scale);
    c.scale(1/scale,1/scale);
    if(p===player&&room.ffa)drawSkillSlots(c);
    // Health bar sits above the nickname; the local skill slots sit below it, right above the hero.
    c.save();c.translate(0,-25);drawHealth(c,p,now,p===player);c.restore();
    c.textAlign='center';c.font='600 12px system-ui';
    c.fillStyle=p.copy||p.skeleton?'#ffd8a0':colors[p.id];c.strokeStyle='#080c15';c.lineWidth=4;
    const label=p.target.name+(p.invisible?' · Скрыт':p===player?' · Вы':'')+(p.level?` · ${p.level}`:'');
    c.strokeText(label,0,0);c.fillText(label,0,0);
    c.restore();
    // Talent effects and summoned allies are visible only to their owner.
    if(p!==player)continue;
    drawSkills(c,p);
    for(const ally of p.target.archers||[]){
      c.save();c.translate(ally.x,ally.y);
      drawArcher(c,{...ally,walk:p.walk,face:ally.aim==null?p.facing:Math.cos(ally.aim)<0?-1:1,
        angle:0,hp:1,maxHp:1},scale,now/1000);
      c.restore();
    }
  }
  if(hasTalent(player,'sight')&&playable()&&!overview){
    const charge=drawLocalStart?Math.max(minimumDraw,drawCharge(player,drawLocalStart,now)):1;
    for(const p of actors.values()){
      if(p===player||!p.hp||p.target.night||room.blind&&Math.hypot(p.x-player.x,p.y-player.y)>room.vision)continue;
      const age=Math.max(0,Math.min(.1,(now-room.snapshot)/1000));
      const {x:tx,y:ty,vx=0,vy=0}=p.target;
      const point=intercept(player,{x:tx+vx*age,y:ty+vy*age,vx,vy},bowSpeed(charge));
      if(!point)continue;
      const x=point.x-player.x,y=point.y-player.y,d=Math.hypot(x,y);
      const clear=clearRange(player,Math.atan2(y,x),bowRange(charge))>=d-.01;
      c.save();c.beginPath();c.arc(point.x,point.y,13/scale,0,Math.PI*2);
      if(!clear)c.setLineDash([5/scale,5/scale]);
      c.strokeStyle='#101721aa';c.lineWidth=4/scale;c.stroke();
      c.strokeStyle='#fff';c.lineWidth=2/scale;c.stroke();c.restore();
    }
  }
  if(room?.pickups?.length){
    room.pickups=room.pickups.filter(p=>now-p.start<1200);
    for(const p of room.pickups)drawPickup(c,p,actors.get(p.id),(now-p.start)/1000,scale);
  }
  for(const a of room?.arrows?.values()??[]){
    const tip=arrowTip(a,now);
    const projectile={...a,angle:a.angle,
      x:a.magic?tip.x:tip.x-22*a.nx,
      y:a.magic?tip.y:tip.y+8-22*a.ny};
    if(a.magic)drawMagicBolt(c,projectile,now);
    else drawArrow(c,projectile);
  }
  room?.effects?.air(c,now);
  for(const p of actors.values())drawDamage(c,p,now,scale);
  if(room?.night)drawNight(c,camera,scale,Math.max(0,room.night-now+room.snapshot),overview);
  if(room?.blind)drawDarkness(c,player,now,scale,room.blind,room.vision);
  c.restore();
  for(const p of actors.values()){
    if(room?.blind||p.target.night||p===camera||!p.hp)continue;
    const x=(p.x-camera.x)*scale,y=(p.y-camera.y)*scale;
    const k=Math.min((innerWidth/2-28)/Math.abs(x),(innerHeight/2-85)/Math.abs(y));
    if(k>=1)continue;
    c.save();c.translate(innerWidth/2+x*k,innerHeight/2+y*k);c.rotate(Math.atan2(y,x));
    c.fillStyle=p.copy||p.skeleton?'#ffd8a0':colors[p.id];c.beginPath();c.moveTo(11,0);c.lineTo(-8,-8);c.lineTo(-4,0);c.lineTo(-8,8);c.fill();
    c.restore();
  }
  if(stick){
    c.strokeStyle='#fff9';c.beginPath();c.arc(stick.x,stick.y,42,0,Math.PI*2);c.stroke();
    c.fillStyle='#fff9';c.beginPath();c.arc(stick.x+42*stick.dx,stick.y+42*stick.dy,14,0,Math.PI*2);c.fill();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
