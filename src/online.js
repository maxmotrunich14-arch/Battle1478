import './style.css';
import './online.css';
import {drawPile} from './boneCurrency.js';
import {drawReaction,drawDamage,drawHealth} from './hitReaction.js';
import {items} from './weapons/catalog.js';
import {sketch} from './itemArt.js';
import {createUpgradeWheel} from './upgrades.js';
import {buildArena,drawGates,drawFires,worldScale} from './arena.js';
import {drawPlayer,player} from './player.js';
import {storage} from './settings.js';
import {advance,reconcile} from './networkMovement.js';
import {drawBow,drawBowCharge} from './weapons/visuals/bow.js';
import {drawWeapon as drawArcher} from './allies.js';
import {drawArrow} from './weapons/visuals/arrow.js';
import {syncArrows,arrowTip} from './arrowMotion.js';
import {createImpacts} from './impacts.js';
import {drawCharge,minimumDraw,bowRange} from './duel.js';
import {drawWalls,clearRange} from './cover.js';
import {rounds,upgrades} from './ffa.js';
import {drawSanctum,drawDrop} from './fountain.js';
import {dodgeRules} from './mobility.js';
import {sfx} from './audio.js';
import {drawSkills} from './progression/skills.js';

const $=id=>document.getElementById(id);
const canvas=$('field'),c=canvas.getContext('2d'),map=buildArena();
const keys=new Set(),actors=new Map(),colors=['#ffcf79','#84eaff','#a6ff9c','#ff9ac7'];
const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
let movementTime=performance.now();
const pending=[],outgoing=[];
let ws,room,stick,sequence=0,lastSent=0,previous=0;
let aim=0,aimTouch=null,rollRequested=false,rollReady=0,shotReady=0,lastAim=0,sentAim=0;
let drawLocalStart=0,mouseDraw=false,spaceDraw=false;
const playable=()=>room?.round&&!room.prep&&!room.result&&player.hp>0;
for(const {name,key,detail} of upgrades){
  const button=document.createElement('button');
  button.innerHTML=`${name}<em>${detail}</em>`;
  button.value=key;
  button.onclick=()=>send({type:'improve',round:room.round,key});
  $('choices').append(button);
}
$('ready').onclick=()=>send({type:'ready',round:room.round});
const wheel=createUpgradeWheel($('upgrades'));
const bag=$('inventory');
$('bag-icon').innerHTML=sketch('bow');
$('bag-weapon').textContent=`${items.bow.name} · экипирован`;
$('bag-stats').textContent=`Урон ${items.bow.damage.join('–')} · натяжение ${items.bow.duration} с · дальность ${bowRange(minimumDraw)}–${bowRange(1)} · одна цель`;
$('inventory-button').onclick=()=>{
  if(!room?.round||room.result)return;
  resetInput();
  wheel.reset();
  bag.showModal();
};
$('bag-close').onclick=()=>bag.close();
$('bag-drop').onclick=()=>$('bones').click();
$('bag-heal').onclick=()=>$('heal').click();
function refreshBag(hp,maxHp,bones,healed){
  $('bag-hp').textContent=`Здоровье: ${hp}/${maxHp}`;
  $('bag-count').textContent=`Кости: ${bones}`;
  $('bag-hint').textContent=healed?'Лечение использовано':'Лечение доступно один раз за раунд';
  $('bag-drop').disabled=$('bones').disabled;
  $('bag-heal').disabled=$('heal').disabled;
  const ctx=$('bag-pile').getContext('2d');
  ctx.clearRect(0,0,72,72);
  if(bones)drawPile(ctx,{x:36,y:36,amount:bones,angles:[-.6,.7,0,1,-1,.2],phase:0},0);
}
function closeTalents(){
  bag.close();
  wheel.reset();
}
function resetRound(){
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
    ffa:mode==='ffa3'||mode==='ffa4',capacity:mode==='ffa3'?3:4});
}
$('mode').onchange=()=>{
  const solo=$('mode').value==='solo';
  $('title-label').hidden=solo;
  $('create').querySelector('button').textContent=solo?'Начать тренировку':'Создать комнату';
};
$('mode').onchange();
$('create').onsubmit=e=>{e.preventDefault();enter('create')};
$('join').onsubmit=e=>{e.preventDefault();enter('join',$('code').value.trim().toUpperCase())};
$('leave').onclick=()=>send({type:'leave'});
$('overview').onclick=()=>{
  if(!room||room.prep)return;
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
    title.textContent=(r.ffa?'FFA · ':'')+r.title;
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
  if(m.type==='list')showList(m);
  if(m.type==='error')$('error').textContent=m.text;
  if(m.type==='left')menu();
  if(m.type==='joined'){
    room=m;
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
      aim=sentAim=m.players.find(p=>p.id===room.id).aim;
    }
    syncArrows(room.arrows,m.arrows,performance.now());
    for(const hit of m.impacts??[])room.effects.add(hit,performance.now());
    if(m.result&&!room.result){
      closeTalents();
      resetInput();
    }
    room.result=m.result;
    room.piles=m.piles;
    const {bones,hp,maxHp,healed,choice}=m.players.find(p=>p.id===room.id);
    const prep=m.result?0:m.prep;
    if(room.prep!==prep||room.choice!==choice){
      room.prep=prep;room.choice=choice;
      $('prep').hidden=!prep;
      $('ready').hidden=!room.solo;
      $('countdown').textContent=`${room.solo?'Тренировка':`Раунд ${m.round}/${rounds}`} · ${choice?'Навык усилен':'Усиль навык'} · ${prep} с`;
      for(const b of $('choices').children){
        b.disabled=!!choice;
        b.classList.toggle('picked',b.value===choice);
      }
    }
    room.snapshot=performance.now();
    if(!hp&&player.hp){closeTalents();resetInput()}
    $('heal').disabled=!hp||!!m.result||bones<3||hp>=maxHp||!!healed;
    $('bones').textContent=`Кости: ${bones} · Бросить G`;
    $('bones').disabled=!hp||!bones||!!m.result;
    refreshBag(hp,maxHp,bones,healed);
    $('result').hidden=!!m.round&&!m.result;
    if(!m.round){
      $('result').textContent=`Ожидаем игроков ${m.players.length}/${room.ffa?room.capacity:2}\n${rounds} раундов`;
    }else if(room.ffa&&m.result){
      const title=m.result.final?'Матч завершён':`Раунд ${m.round} завершён`;
      const rows=m.result.scores.map(s=>`${s.name}${s.id===room.id?' (вы)':''}  ·  ${s.dealt}`).join('\n');
      const next=m.result.final?'':'\nСледующий раунд через '+m.result.seconds+' с';
      const text=`${title}\nСуммарный урон\n${rows}${next}`;
      if($('result').textContent!==text)$('result').textContent=text;
    }else if(m.result){
      const title=m.result.loser===room.id?'Поражение':m.result.winner===room.id?'Победа!':'Раунд завершён';
      const scores=m.result.scores?.map(s=>`${s.name} · ${s.wins}`).join('\n')||'';
      const text=m.result.final?`Матч завершён\n${scores?'Победы по раундам\n'+scores:m.result.text}`:
        `${title}\n${m.result.text}\nСледующий раунд через ${m.result.seconds} с`;
      if($('result').textContent!==text)$('result').textContent=text;
    }
    const size=room.ffa&&m.round?`FFA ${m.round}/${rounds} · в живых: ${m.players.filter(p=>p.hp).length}${hp?'':' · наблюдение'}`:m.round?`Раунд ${m.round}/${rounds}`:`${m.players.length}/${room.capacity}`;
    if($('size').textContent!==size)$('size').textContent=size;
    const bodies=m.copy?[...m.players,m.copy]:m.players;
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
          if(actor!==player)sfx.dummyHit(p.x,p.y,player);
        }
        if(actor===player)sfx.heroHurt();
      }
      if(!actor.hp&&p.hp){
        actor.reaction=null;
        actor.reborn=performance.now();
      }
      actor.hp=p.hp;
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
      // Other players' dodges are hidden: draw them normally while the server still skips damage.
      if(actor!==player)actor.dodge=null;
      if(p.id===room.id)reconcile(player,p,pending);
    }
  }
}
$('talent-button').onclick=()=>{
  if(!room?.round||room.result)return;
  resetInput();
  wheel.toggle();
};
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
  if(room.prep&&e.code!=='Escape')return;
  if(e.code==='KeyQ'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    e.preventDefault();
    if(bag.open)bag.close();
    else $('inventory-button').click();
    return;
  }
  if(bag.open)return;
  if(e.code==='KeyG'&&!e.repeat&&!wheel.open)$('bones').click();
  if(e.code==='KeyE'&&!e.repeat){
    e.preventDefault();
    $('talent-button').click();
    return;
  }
  if(wheel.open)return;
  if(e.code==='KeyM'&&!e.repeat)$('overview').click();
  if(e.code==='Escape')send({type:'leave'});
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
  const keyboard=keys.size>0&&!wheel.open&&!bag.open;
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
// Three empty slots above the local hero; future skill icons and cooldowns will live here.
function drawSkillSlots(c){
  for(const x of [-27,0,27]){
    c.beginPath();c.arc(x,16,10.5,0,Math.PI*2);
    c.fillStyle='#0b101ce6';c.fill();
    c.lineWidth=2;c.strokeStyle='#c9a267';c.stroke();
    c.beginPath();c.arc(x,16,7.6,0,Math.PI*2);
    c.lineWidth=1;c.strokeStyle='#e6bf7566';c.stroke();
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
  const overview=room&&(room.prep||$('overview').getAttribute('aria-pressed')==='true');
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
  if(room){
    drawSanctum(c,now/1000);
    drawWalls(c);
    if(overview)for(const p of actors.values()){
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
    drawPile(c,{...pile,angles:[-.6,.7,0,1,-1,.2],phase:pile.x},now/1000);
    c.fillStyle='#ffe8ae';c.font='bold 16px monospace';c.fillText('×'+pile.amount,pile.x+15,pile.y-10);
  }
  for(const p of [...actors.values()].sort((a,b)=>a.y-b.y)){
    const angle=p===player?aim:p.target.aim;
    if(!p.dodge)p.facing=Math.cos(angle)<0?-1:1;
    c.save();
    const pose=drawReaction(c,p,now,drawPlayer);
    if(!p.dodge&&p.hp){
      c.save();c.translate(p.x,p.y);
      if(p===player&&drawLocalStart){
        c.save();c.rotate(angle);
        const charge=drawCharge(p,drawLocalStart,now);
        const end=clearRange(p,angle,bowRange(charge));
        c.strokeStyle=charge<minimumDraw?'#ff968988':'#ffdf98be';c.setLineDash([12,9]);
        c.beginPath();c.moveTo(Math.min(50,end),0);c.lineTo(end,0);c.stroke();c.setLineDash([]);
        c.fillStyle=c.strokeStyle;c.fillRect(end-2,-6,3,12);
        c.restore();
      }
      if(pose)pose(c);
      c.rotate(angle);
      const charge=p===player?(drawLocalStart?drawCharge(p,drawLocalStart,now):0):p.drawCharge;
      drawBow(c,{id:'bow'},charge>0?charge:null);
      c.restore();
      if(charge)drawBowCharge(c,{x:p.x,y:p.y+15},charge,minimumDraw);
    }
    c.restore();
    if(!p.hp||overview)continue;
    c.save();
    c.translate(p.x,p.y-48-26/scale);
    c.scale(1/scale,1/scale);
    if(p===player)drawSkillSlots(c);
    // Health bar sits above the nickname; the local skill slots sit below it, right above the hero.
    c.save();c.translate(0,-25);drawHealth(c,p,now,p===player);c.restore();
    c.textAlign='center';c.font='bold 14px system-ui';
    c.fillStyle=p.copy?'#ffd8a0':colors[p.id];c.strokeStyle='#080c15';c.lineWidth=4;
    const label=p.target.name+(p===player?' · Вы':'');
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
  for(const a of room?.arrows?.values()??[]){
    const tip=arrowTip(a,now);
    drawArrow(c,{angle:a.angle,x:tip.x-22*a.nx,y:tip.y+8-22*a.ny});
  }
  room?.effects?.air(c,now);
  for(const p of actors.values())drawDamage(c,p,now,scale);
  c.restore();
  for(const p of actors.values()){
    if(p===camera||!p.hp)continue;
    const x=(p.x-camera.x)*scale,y=(p.y-camera.y)*scale;
    const k=Math.min((innerWidth/2-28)/Math.abs(x),(innerHeight/2-85)/Math.abs(y));
    if(k>=1)continue;
    c.save();c.translate(innerWidth/2+x*k,innerHeight/2+y*k);c.rotate(Math.atan2(y,x));
    c.fillStyle=p.copy?'#ffd8a0':colors[p.id];c.beginPath();c.moveTo(11,0);c.lineTo(-8,-8);c.lineTo(-4,0);c.lineTo(-8,8);c.fill();
    c.restore();
  }
  if(stick){
    c.strokeStyle='#fff9';c.beginPath();c.arc(stick.x,stick.y,42,0,Math.PI*2);c.stroke();
    c.fillStyle='#fff9';c.beginPath();c.arc(stick.x+42*stick.dx,stick.y+42*stick.dy,14,0,Math.PI*2);c.fill();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
