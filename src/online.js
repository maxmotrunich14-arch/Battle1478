import './style.css';
import './online.css';
import './art/banner.js';
import './art/citadel.css';
import {decorateArena,drawFootShadow,drawTeamMarker,visualOptions} from './art/citadel.js';
import {boneIconUrl} from './boneCurrency.js';
import {drawSkeleton,infantry} from '../classic/src/enemies.js';
import {drawReaction,drawDamage,drawHealth,drawTrainingResources,drawResourceFrame} from './hitReaction.js';
import {items} from './weapons/catalog.js';
import {iconURL,healingFlask} from './art/pixels.js';
import {createPaths} from './paths.js';
import {createUpgradeWheel} from './upgrades.js';
import {heroSubclasses,heroSchools} from './heroTree.js';
import {buildArena,drawGates,drawFires,worldScale,arena} from './arena.js';
import {drawPlayer,player} from './player.js';
import {storage} from './settings.js';
import {advance,reconcile} from './networkMovement.js';
import {drawBow,drawBowCharge} from './weapons/visuals/bow.js';
import {drawArrow} from './weapons/visuals/arrow.js';
import {syncArrows,arrowTip} from './arrowMotion.js';
import {pushSample,sampleMotion,smoothAngle,remoteDelay} from './remoteMotion.js';
import {createImpacts} from './impacts.js';
import {drawCharge,minimumDraw,bowRange} from './duel.js';
import {drawWalls,clearRange} from './cover.js';
import {rounds} from './ffa.js';
import {drawSanctum,drawFountain,drawDrop,drawPickup,drawHeap} from './fountain.js';
import {dodgeRules} from './mobility.js';
import {hudSize,hudOffset,hudObscured,hudOpacity} from './characterHud.js';
import {resourcesEnabled,manaCost,energyCost} from './resources.js';
import {sfx} from './audio.js';
import {followCamera,boundCamera} from './followCamera.js';
import {createHostPeers,createGuestPeer} from './p2p.js';

const $=id=>document.getElementById(id);
function wsEndpoint(value){
  if(!value)return `${location.protocol==='https:'?'wss':'ws'}://${location.host}/rooms`;
  try{
    const url=new URL(value,location.href);
    if(url.protocol==='https:')url.protocol='wss:';
    if(url.protocol==='http:')url.protocol='ws:';
    if(url.protocol!=='ws:'&&url.protocol!=='wss:')throw new Error('protocol');
    if(url.pathname==='/'||url.pathname==='')url.pathname='/rooms';
    return url.toString();
  }catch{
    return `${location.protocol==='https:'?'wss':'ws'}://${location.host}/rooms`;
  }
}
const query=new URLSearchParams(location.search);
const controlUrl=wsEndpoint(query.get('server'));
const localUrl=wsEndpoint('');
const canHost=import.meta.env.DEV||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const preview=import.meta.env.DEV?(await import('./devPreview.js')).createPreview():null;
const cameraScale=()=>Math.min(1.1,Math.max(.58,innerWidth/1350))/1.45;
const viewCamera={x:0,y:0,ready:false};
const cameraBounds=arena.radius+100;
let cameraTarget=null,mousePosition=null;
let screenCamera={x:0,y:0,scale:1,offset:0};
function mouseAim(){
  if(!mousePosition)return;
  aim=Math.atan2(mousePosition.y-innerHeight/2-screenCamera.offset-(player.y-screenCamera.y)*screenCamera.scale,
    mousePosition.x-innerWidth/2-(player.x-screenCamera.x)*screenCamera.scale);
}
let previewEntered=false;
const canvas=$('field'),c=canvas.getContext('2d');
let map=buildArena(true);
const art=visualOptions(new URLSearchParams(location.search).has('off')?location.search:storage.read('arena-art',''));
decorateArena(map,art);
document.body.classList.toggle('citadel',art.ui);
for(const input of $('art-options').querySelectorAll('input')){
  input.checked=art[input.value];
  input.onchange=()=>{
    art[input.value]=input.checked;
    document.body.classList.toggle('citadel',art.ui);
    if(input.value!=='ui'){
      map=buildArena(true);
      decorateArena(map,art);
    }
    storage.write('arena-art','off='+Object.keys(art).filter(k=>!art[k]).join(','));
  };
}
const keys=new Set(),actors=new Map(),colors=['#ffcf79','#84eaff','#a6ff9c','#ff9ac7'];
const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
let movementTime=performance.now();
const pending=[],outgoing=[];
let ws,game=null,room,stick,sequence=0,lastSent=0,previous=0;
let hostPending=null,hostHosted=null,hostLocal=null,hostRtc=null;
let guestJoinPending=null,guestPending=false,guestHosted=null,guestRtc=null;
let fallbackNotice=null,noticeTimer=null;
let pingTimer=null,pingSent=0,pingEwma=null;
let aim=0,aimTouch=null,rollRequested=false,rollReady=0,shotReady=0,lastAim=0,sentAim=0;
let drawLocalStart=0,mouseDraw=false,spaceDraw=false;
const playable=()=>room?.round&&!room.prep&&!room.result&&player.hp>0;
const resourceButtons=['C','V','R'].map(key=>{
  const button=document.createElement('button');
  button.className='mana-action';
  button.textContent=`${key} · ${manaCost} маны`;
  button.hidden=true;
  button.onclick=()=>{
    if(playable()&&resourcesEnabled(room)&&player.mana>=manaCost)
      send({type:'test-ability',key,round:room.round});
  };
  $('roll').before(button);
  return button;
});
$('ready').onclick=()=>send({type:'ready',round:room.round});
$('training-cheats').hidden=true;
$('infinite-bones').onclick=()=>send({type:'training-toggle',resource:'bones',round:room.round});
$('reopen').onclick=openTalentWheel;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function duelScore(m){
  if(room.solo||room.ffa||m.players.length!==2||!m.round)return;
  const mine=m.players.find(p=>p.id===room.id);
  const other=m.players.find(p=>p.id!==room.id);
  const wins=p=>m.wins[p.id];
  return {name:other.name,text:`${wins(mine)} : ${wins(other)}`};
}
function updateStage(m){
  const previousStage=room.stage;
  room.stage=m.stage;
  if(previousStage!==m.stage){
    if(wheel.open)wheel.toggle();
    if(paths.open)paths.close();
  }
  const fighting=!!m.round&&!m.stage&&!m.result;
  $('drop-clock').hidden=!fighting;
  if(fighting){
    const label=room.dev?`Убийств: ${m.kills} · Возрождение: 2,2 с`:
      `Фонтан: ${m.dropSeconds?m.dropSeconds+' с':'нет места'}`;
    if($('drop-clock').textContent!==label)$('drop-clock').textContent=label;
  }
  const key=[m.round,m.stage,m.prep,m.readyCount,m.ready,m.players.length].join('/');
  if(room.stageKey===key)return;
  room.stageKey=key;
  if(!m.stage){delete $('hud').dataset.stage;return}
  $('hud').dataset.stage=m.stage;
  $('reopen').hidden=m.stage!=='ready';
  const heading=$('round-heading'),score=$('duel-score'),duel=duelScore(m);
  heading.hidden=false;
  heading.textContent=`Раунд ${m.round} из ${m.roundLimit}${m.round>4?' · Дополнительный':''}`;
  score.hidden=!duel||m.stage!=='ready';
  if(!score.hidden){
    score.firstElementChild.textContent='Вы';
    score.querySelector('b').textContent=duel.text;
    score.lastElementChild.textContent=duel.name;
  }
  $('ready').hidden=m.stage!=='ready';
  $('ready').disabled=!!m.ready;
  $('ready').textContent=m.ready?`Готовы ${m.readyCount}/${m.players.length}`:'Готов · W';
  const count=$('countdown');
  if(m.stage==='count'){
    count.textContent=m.prep;
    count.getAnimations().forEach(a=>a.cancel());
    if(!reduced.matches)count.animate([{transform:'scale(1.09)',opacity:.8},{transform:'scale(1)',opacity:1}],{duration:180,easing:'ease-out'});
  }
  if(m.stage==='ready'){
    count.textContent=m.ready?'Ждём остальных игроков':'После готовности — обратный отсчёт';
  }
}
// Просмотр классов изолирован от состояния игрока и сетевых команд.
const paths=createPaths($('paths'),()=>wheel.resume());
const schoolOf=id=>heroSchools.find(s=>s===id||heroSubclasses[s]===id);
const unlocked=id=>!!schoolOf(id);
const wheel=createUpgradeWheel($('upgrades'),{
  points:0,
  unlocked,populated:()=>true,
  studied:()=>false,
  availableCount:()=>0,requirement:id=>unlocked(id)?'Только просмотр':'Пока закрыт'
},{
  onSubclass(branch,subclass){
    if(!unlocked(subclass))return;
    wheel.toggle();
    paths.show(branch,!room.ffa);
  }
});
$('finish-training').onclick=()=>send({type:'finish-training',round:room.round});
$('test-blood-collection').onclick=()=>{
  if(!room?.dev||$('round-vial'))return;
  resetInput();
  const total=room.blood??0;
  showVial(room.devCollectedBlood??room.startBlood??0,total);
  room.devCollectedBlood=total;
};
const bag=$('inventory');
const bowIcon=iconURL(ctx=>{
  ctx.translate(32,32);ctx.rotate(-Math.PI/4);ctx.scale(.77,.77);
  ctx.translate(-19,0);drawBow(ctx,items.bow,null);
});
$('bag-icon').innerHTML=`<img alt="" src="${bowIcon}"><span>${items.bow.name}</span>`;
$('bag-heal').querySelector('img').src=iconURL(ctx=>healingFlask(ctx,10,6));
$('bones').querySelector('.bone-icon').src=boneIconUrl;
$('bag-drop').querySelector('img').src=boneIconUrl;
$('bag-icon').title=`Экипирован · Урон ${items.bow.damage.join('–')} · натяжение ${items.bow.duration} с · дальность ${bowRange(minimumDraw)}–${bowRange(1)}`;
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
  bag.close();
  wheel.reset();
  paths.reset();
}
function resetRound(){
  viewCamera.ready=false;
  mousePosition=null;
  $('reopen').hidden=$('round-heading').hidden=$('duel-score').hidden=true;
  $('notice').hidden=true;
  delete $('hud').dataset.stage;
  $('drop-clock').hidden=true;
  if(!room?.ffa)keys.clear();
  $('overview').setAttribute('aria-pressed','false');
  pending.length=outgoing.length=sequence=lastSent=0;
  actors.clear();
  resetInput();
  rollReady=shotReady=0;
  drawLocalStart=0;
  $('result').hidden=true;
  hideVial();
  $('prep').hidden=true;
}
$('nick').value=storage.read('arena-nick','');
function sendControl(data){
  if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));
}
function send(data){
  if(game){game.send(data);return}
  sendControl(data);
}
function pingText(ms){
  return Number.isFinite(ms)?`Пинг: ${Math.round(ms)} мс`:'Пинг: …';
}
function pingQuality(ms){
  if(!Number.isFinite(ms))return'';
  return ms<60?'ping-good':ms<120?'ping-warn':'ping-bad';
}
function renderPing(){
  const quality=pingQuality(pingEwma);
  for(const id of ['ping','lobby-ping']){
    const el=$(id);
    if(!el)continue;
    el.textContent=pingText(pingEwma);
    el.className=quality;
  }
}
function stopPing(){
  clearInterval(pingTimer);
  pingTimer=null;
  pingSent=0;
  pingEwma=null;
  renderPing();
}
function sendPing(){
  if(!game&&ws?.readyState!==WebSocket.OPEN)return;
  pingSent=performance.now();
  send({type:'ping',t:pingSent});
}
function startPing(){
  if(pingTimer)return;
  sendPing();
  pingTimer=setInterval(sendPing,2000);
}
function receivePong(m){
  if(!Number.isFinite(m?.t)||m.t!==pingSent)return;
  const rtt=Math.max(0,performance.now()-m.t);
  pingEwma=pingEwma==null?rtt:pingEwma*.7+rtt*.3;
  renderPing();
}
function showNotice(text,ms=5000){
  clearTimeout(noticeTimer);
  const el=$('notice');
  el.textContent=text;
  el.hidden=!text;
  if(text)noticeTimer=setTimeout(()=>{el.hidden=true},ms);
}
function closeHostLocal(){
  const local=hostLocal;
  if(!local)return;
  hostLocal=null;
  if(game===local.transport)game=null;
  local.socket.onopen=local.socket.onmessage=local.socket.onclose=local.socket.onerror=null;
  try{local.socket.close()}catch{}
}
function cleanupHost(sendClose=true){
  const info=hostHosted;
  if(hostRtc){hostRtc.close();hostRtc=null}
  closeHostLocal();
  hostHosted=null;
  if(sendClose&&info)sendControl({type:'host-close',code:info.code});
}
function openHostRoom(info,pending){
  closeHostLocal();
  if(hostRtc){hostRtc.close();hostRtc=null}
  const rtc=createHostPeers({
    localUrl,
    sendSignal:(peerId,data)=>sendControl({type:'signal',code:info.code,to:peerId,data})
  });
  rtc.configure(info.iceServers??[]);
  hostRtc=rtc;
  hostHosted={...info,locked:false};
  const socket=new WebSocket(localUrl);
  const transport={kind:'local',send(data){if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data))}};
  const local={socket,transport};
  hostLocal=local;
  game=transport;
  socket.onopen=()=>{
    if(hostLocal!==local)return;
    socket.send(JSON.stringify({type:'create',code:info.code,name:pending.name,
      title:info.title||pending.title,ffa:info.ffa,capacity:info.capacity}));
  };
  socket.onmessage=event=>{
    if(hostLocal!==local)return;
    let m;
    try{m=JSON.parse(event.data)}catch{return}
    if(m.type==='list')return;
    if(m.type==='pong'){receivePong(m);return}
    if(m.type==='error'&&!room){
      cleanupHost(true);
      menu();
      $('error').textContent=m.text||'Не удалось создать комнату';
      return;
    }
    if(m.type==='joined'&&hostHosted)hostHosted={...hostHosted,code:m.code,title:m.title};
    if(m.type==='state'&&m.round>0&&hostHosted&&!hostHosted.locked){
      hostHosted={...hostHosted,locked:true};
      sendControl({type:'host-lock',code:info.code});
    }
    receive(m);
  };
  socket.onclose=()=>{
    if(hostLocal!==local)return;
    cleanupHost(true);
    if(room)menu();
    $('error').textContent='Локальный хост матча остановлен.';
  };
  socket.onerror=()=>{};
}
function cleanupGuest(sendLeave=true){
  const info=guestHosted;
  if(guestRtc){guestRtc.close();guestRtc=null}
  guestPending=false;
  guestHosted=null;
  guestJoinPending=null;
  if(game?.kind==='rtc')game=null;
  if(sendLeave&&info)sendControl({type:'host-leave',code:info.code});
}
function requestHostFallback(code){
  if(!guestHosted)return;
  $('status').textContent='● Подключение через сервер…';
  sendControl({type:'host-fallback',code});
  if(guestRtc){guestRtc.close();guestRtc=null}
  guestPending=false;
  if(game?.kind==='rtc')game=null;
}
function switchToFallback(m){
  const text=m.text||'Прямое соединение недоступно — матч идёт через общий сервер.';
  if(hostHosted||hostLocal)cleanupHost(false);
  if(guestHosted||guestRtc||guestPending||guestJoinPending)cleanupGuest(false);
  hostPending=null;
  game=null;
  if(room||!$('hud').hidden)menu();
  fallbackNotice=text;
}
function startGuestPeer(m){
  const pending=guestJoinPending;
  guestJoinPending=null;
  if(!pending)return;
  guestHosted={...m,name:pending.name};
  guestPending=true;
  $('error').textContent='';
  $('status').textContent='● Подключение напрямую…';
  let controller=null;
  controller=createGuestPeer({
    iceServers:m.iceServers??[],
    timeoutMs:10000,
    sendSignal:data=>sendControl({type:'signal',to:'host',data}),
    onOpen(transport){
      if(guestRtc!==controller)return;
      guestPending=false;
      game={kind:'rtc',send:data=>transport.send(data)};
      send({type:'join',name:pending.name,code:m.code});
    },
    onMessage(msg){
      if(guestRtc!==controller)return;
      if(msg.type==='pong'){receivePong(msg);return}
      if(msg.type==='error'&&!room){
        cleanupGuest(true);
        menu();
        $('error').textContent=msg.text||'Не удалось войти в комнату';
        return;
      }
      receive(msg);
    },
    onFail(){
      if(guestRtc!==controller)return;
      requestHostFallback(m.code);
    },
    onClose(){
      if(guestRtc!==controller)return;
      requestHostFallback(m.code);
    }
  });
  guestRtc=controller;
}
function menu(){
  closeTalents();
  keys.clear();
  room=null;
  resetRound();
  $('hud').hidden=true;
  $('lobby').hidden=false;
}
function hostOptionVisible(){
  return canHost&&!['solo','dev'].includes($('mode').value);
}
function refreshHostOption(){
  $('host-label').hidden=!hostOptionVisible();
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
  if(type==='create'&&hostOptionVisible()&&$('host-local').checked){
    const pending={name,title:$('title').value.trim(),ffa:mode==='ffa3'||mode==='ffa4',
      capacity:mode==='duel'?2:mode==='ffa3'?3:4};
    hostPending=pending;
    sendControl({type:'host-open',...pending});
    return;
  }
  send({type,name,code,title:$('title').value.trim(),solo:mode==='solo',dev:mode==='dev',
    ffa:mode==='ffa3'||mode==='ffa4',capacity:mode==='duel'?2:mode==='ffa3'?3:4});
}
$('mode').onchange=()=>{
  const solo=['solo','dev'].includes($('mode').value);
  $('title-label').hidden=solo;
  refreshHostOption();
  $('create').querySelector('button').textContent=solo?'Начать тренировку':'Создать комнату';
};
$('mode').onchange();
$('create').onsubmit=e=>{e.preventDefault();enter('create')};
$('join').onsubmit=e=>{e.preventDefault();enter('join',$('code').value.trim().toUpperCase())};
function hideVial(){
  $('round-vial')?.remove();
  $('hud').classList.remove('collecting');
}
function showVial(from,total){
  hideVial();
  const frame=document.createElement('iframe');
  frame.id='round-vial';
  frame.title='Сбор крови';
  frame.tabIndex=-1;
  frame.src=`./blood-vial-preview.html?game&from=${from}&gain=${Math.max(0,total-from)}`;
  const sources=room.effects.collect(performance.now());
  const scale=cameraScale();
  const overview=$('overview').getAttribute('aria-pressed')==='true';
  const zoom=overview?Math.max(.06,Math.min(innerWidth/2800,(innerHeight-175)/2800)):scale;
  const camera=viewCamera;
  const points=sources.map(p=>({
    x:innerWidth/2+(p.x-(overview?0:camera.x))*zoom,
    y:innerHeight/2+(p.y-(overview?0:camera.y))*zoom+(overview?2.5:0)
  }));
  frame.onload=()=>frame.contentWindow.postMessage({type:'blood-sources',points},location.origin);
  $('hud').before(frame);
  $('hud').classList.add('collecting');
  setTimeout(()=>{if(frame.isConnected)hideVial()},3400);
}
function leaveMatch(){
  if(room?.capacity===2&&room.round&&!room.result?.final&&
    !confirm('Выйти из дуэли? Матч завершится для обоих игроков.'))return;
  if(guestHosted||guestRtc||guestPending||guestJoinPending){
    cleanupGuest(true);
    menu();
    return;
  }
  if(hostHosted||hostLocal){
    if(game)send({type:'leave'});
    cleanupHost(true);
    menu();
    return;
  }
  send({type:'leave'});
}
$('leave').onclick=leaveMatch;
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
function joinHosted(code){
  const name=$('nick').value.trim();
  if(!name){
    $('error').textContent='Введите имя игрока';
    $('nick').focus();
    return;
  }
  storage.write('arena-nick',name);
  sfx.unlock();
  $('error').textContent='';
  guestJoinPending={code,name};
  sendControl({type:'host-join',code,name});
}
function showList({list,capacity}){
  $('count').textContent=list.length;
  $('list').replaceChildren(...list.map(r=>{
    const row=document.createElement('div');
    row.className='row';
    const title=document.createElement('strong'),count=document.createElement('span'),button=document.createElement('button');
    title.textContent=(r.hosted?'P2P · ':'')+(r.ffa?'FFA · ':r.capacity===2?'1 на 1 · ':'')+r.title;
    const limit=r.capacity??capacity;
    count.textContent=`${r.count}/${limit}`;
    button.disabled=r.count>=limit;
    button.textContent=button.disabled?'Занято':'Войти';
    button.onclick=()=>r.hosted?joinHosted(r.code):enter('join',r.code);
    row.append(title,count,button);
    return row;
  }));
}
function receive(m){
  if(m.type==='list'&&!room)showList(m);
  if(m.type==='error')$('error').textContent=m.text;
  if(m.type==='left'){
    if(hostHosted||hostLocal)cleanupHost(false);
    if(guestHosted||game?.kind==='rtc')cleanupGuest(false);
    menu();
  }
  if(m.type==='joined'){
    room=m;
    $('hud').classList.toggle('arena-mode',!m.ffa);
    document.activeElement?.blur();
    $('lobby').hidden=true;
    $('hud').hidden=false;
    $('room').textContent=m.dev?'DEV · Тренировочное поле':m.solo?'Соло с копией':m.title;
    $('invite').hidden=!!m.solo;
    $('size').hidden=!!m.solo;
    $('invite').textContent=`Код: ${m.code}`;
    $('size').textContent='';
    startPing();
  }
  if(m.type==='state'&&room){
    const receivedAt=performance.now();
    if(room.round!==m.round||!room.arrows){
      hideVial();
      room.startBlood=m.players.find(p=>p.id===room.id).blood??0;
      resetRound();
      room.round=m.round;
      room.arrows=new Map();
      room.effects=createImpacts();
      room.pickups=[];
      aim=sentAim=m.players.find(p=>p.id===room.id).aim;
      if(fallbackNotice){
        showNotice(fallbackNotice,6000);
        fallbackNotice=null;
      }
    }
    syncArrows(room.arrows,m.arrows,receivedAt);
    for(const hit of m.impacts??[])room.effects.add(hit,performance.now());
    if(m.result&&!room.result){
      closeTalents();
      resetInput();
      if(bag.open)bag.close();
      if(m.round&&!room.dev&&(m.result.winner!=null||m.result.scores))
        showVial(room.startBlood,m.players.find(p=>p.id===room.id).blood??0);
    }
    room.result=m.result;
    $('hud').classList.toggle('intermission',!room.ffa&&(!m.round||!!m.result));
    room.piles=m.piles;
    const self=m.players.find(p=>p.id===room.id);
    $('training-cheats').hidden=!room.solo||m.stage!=='ready';
    if(room.solo){
      $('infinite-bones').setAttribute('aria-pressed',String(!!self.infiniteBones));
      $('infinite-bones').textContent=self.infiniteBones?'∞ Кости: вкл':'∞ Кости: выкл';
    }
    const {bones,hp,maxHp,healed}=self;
    $('finish-training').hidden=room.dev||!room.solo||!!m.skeleton||!!m.result||!!m.prep;
    $('test-blood-collection').hidden=!room.dev;
    const prep=m.result?0:m.prep;
    if(!room.ffa){
      room.prep=prep;
      $('prep').hidden=!m.stage;
      updateStage(m);
    }else if(room.prep!==prep){
      room.prep=prep;
      $('prep').hidden=!prep;
      $('ready').hidden=!room.solo;
      $('countdown').textContent=`Раунд ${m.round}/${rounds} · ${prep} с · Подготовка`;
    }
    room.snapshot=receivedAt;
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
      const text=`${title}\nСуммарный урон\n${rows}${next}`;
      if($('result').textContent!==text)$('result').textContent=text;
    }else if(m.result){
      const title=m.result.loser===room.id?'Поражение':m.result.winner===room.id?'Победа!':'Раунд завершён';
      const scores=duel?`Вы  ${duel.text}  ${duel.name}`:m.result.scores?.map(s=>`${s.name} · ${s.wins}`).join('\n')||'';
      const end=duel&&m.result.champion?(m.result.champion.id===room.id?'Вы выиграли матч!':'Матч проигран'):
        m.result.champion?`Победитель матча: ${m.result.champion.name}`:'Матч завершён';
      const text=m.result.final?`${end}\n${scores||m.result.text}`:
        `Раунд ${m.round} · ${title}\n${scores||m.result.text}${m.result.extended?'\nНичья · ещё два раунда':''}\nПодготовка через ${m.result.seconds} с`;
      if($('result').textContent!==text)$('result').textContent=text;
    }
    const size=room.ffa&&m.round?`FFA ${m.round}/${rounds} · в живых: ${m.players.filter(p=>p.hp).length}${hp?'':' · наблюдение'}`:m.round?`Раунд ${m.round}/${m.roundLimit}`:`${m.players.length}/${room.capacity}`;
    const status=duel?`${size} · Вы ${duel.text} ${duel.name}`:size;
    if($('size').textContent!==status)$('size').textContent=status;
    const bodies=[...m.players];
    if(m.targets)bodies.push(...m.targets);
    if(m.copy)bodies.push(m.copy);
    if(m.ally)bodies.push(m.ally);
    if(m.skeleton)bodies.push(m.skeleton);
    for(const id of actors.keys())if(!bodies.some(p=>p.id===id))actors.delete(id);
    for(const p of bodies){
      if(!actors.has(p.id)){
        const actor=p.id===room.id?player:{speed:186,hurtFlash:0};
        const aim=Number.isFinite(p.aim)?p.aim:0;
        actors.set(p.id,Object.assign(actor,p,{walk:0,vx:0,vy:0,reaction:null,reborn:null,
          motion:[],aimView:aim,aimTarget:aim}));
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
      if(actor===player){
        const balance=p.blood??0,gain=balance-(room.blood??balance);
        if(room.blood!==balance){
          const badge=$('blood'),bonus=badge.querySelector('span');
          badge.querySelector('b').textContent=balance;
          bonus.textContent=gain>0?`+${gain}`:'';
          if(gain>0)bonus.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(18px)'}],1000);
          room.blood=balance;
        }
      }
      if(p.skeleton)sfx.updateSkeleton(m.dt||1/30,actor,player);
      actor.maxHp=p.maxHp;
      actor.speed=p.speed||186;
      actor.dodgeCooldown=p.dodgeCooldown||0;
      actor.mana=p.mana;actor.energy=p.energy;
      actor.drawCharge=p.drawCharge||0;
      if(actor===player&&p.recovery>0){
        shotReady=performance.now()+p.recovery;
        drawLocalStart=0;
      }
      actor.target=p;
      if(actor!==player){
        pushSample(actor.motion,receivedAt,p.x,p.y,p.dodge);
        if(Number.isFinite(p.aim))actor.aimTarget=p.aim;
      }
    if(p.id===room.id)reconcile(player,p,pending);
    }
  }
  for(const button of resourceButtons){
    button.hidden=!room||!resourcesEnabled(room);
    button.disabled=!playable()||player.mana<manaCost;
  }
  $('roll').disabled=!!room&&resourcesEnabled(room)&&player.energy<energyCost;
  $('roll').textContent=room&&resourcesEnabled(room)?'Уворот · Shift · 50 энергии':'Уворот';
}
function openTalentWheel(){
  if(!room?.round||room.result||room.stage==='count'||!player.hp||bag.open)return;
  resetInput();
  if(paths.open){paths.close();return}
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
  const socket=ws=new WebSocket(controlUrl);
  const timer=setTimeout(()=>socket.close(),20000);
  socket.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.type==='pong'){receivePong(m);return}
    if(m.type==='hosted'){
      const pending=hostPending;
      hostPending=null;
      if(pending)openHostRoom(m,pending);
      return;
    }
    if(m.type==='peer-joined')return;
    if(m.type==='peer-left'){hostRtc?.peerLeft(m.from);return}
    if(m.type==='signal'){
      if(m.from==='host')guestRtc?.signal(m.data);
      else if(m.from)hostRtc?.signal(m.from,m.data);
      return;
    }
    if(m.type==='host-joined'){
      if(guestJoinPending)startGuestPeer(m);
      return;
    }
    if(m.type==='host-fallback'){
      switchToFallback(m);
      return;
    }
    if(m.type==='host-closed'){
      $('status').textContent='● В сети';
      if(guestHosted||guestRtc||guestPending||guestJoinPending){
        cleanupGuest(false);
        menu();
        $('error').textContent=m.text||'Хост закрыл комнату.';
      }
      return;
    }
    if(m.type==='error'){
      if(hostPending)hostPending=null;
      if(guestJoinPending){guestJoinPending=null;guestHosted=null;}
    }
    if(m.type==='list'){
      clearTimeout(timer);
      connected(true);
      attempt=0;
      startPing();
    }
    receive(m);
    if(preview&&m.type==='list'&&!previewEntered){
      previewEntered=true;
      $('nick').value||='Разработчик';
      $('mode').value='dev';
      $('mode').onchange();
      enter('create');
    }
  };
  socket.onclose=async()=>{
    previewEntered=false;
    clearTimeout(timer);
    stopPing();
    cleanupHost(false);
    cleanupGuest(false);
    hostPending=guestJoinPending=null;
    fallbackNotice=null;
    menu();
    connected(false);
    showList({list:[]});
    if(attempt<3){
      $('error').textContent=`Нет связи. Повторное подключение (${attempt+1}/3)…`;
      setTimeout(()=>connect(attempt+1),2500);
      return;
    }
    $('status').textContent='Нет связи';
    $('error').textContent=query.get('server')
      ?'Сервер не отвечает. Проверьте соединение и повторите попытку.'
      :await connectionError();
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
    if(room.stage==='ready'&&e.code==='KeyE'&&!e.repeat)openTalentWheel();
    if(e.code==='KeyW'&&!wheel.open&&!paths.open&&!$('ready').hidden&&!e.repeat)$('ready').click();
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
  if(!e.repeat&&['KeyC','KeyV','KeyR'].includes(e.code)){
    resourceButtons[['KeyC','KeyV','KeyR'].indexOf(e.code)].click();
  }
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
    mousePosition={x:e.clientX,y:e.clientY};mouseAim();
    if(e.button===0){mouseDraw=true;canvas.setPointerCapture(e.pointerId);beginBowDraw()}
    return;
  }
  if(stick)return;
  canvas.setPointerCapture(e.pointerId);
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
};
canvas.onpointermove=e=>{
  if(room&&e.pointerType==='mouse'){mousePosition={x:e.clientX,y:e.clientY};mouseAim()}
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
  if(playable()&&performance.now()>=rollReady&&(!resourcesEnabled(room)||player.energy>=energyCost)){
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
  send({type:'move',round:room.round,inputs:outgoing,angle:aim});
  outgoing.length=0;
  lastSent=lastAim=now;sentAim=aim;
}
function input(now,dt){
  const keyboard=keys.size>0&&!wheel.open&&!paths.open&&!bag.open;
  let x=keyboard?pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'):(stick?.dx??0);
  let y=keyboard?pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'):(stick?.dy??0);
  const roll=rollRequested&&now>=rollReady&&!player.dodge&&(!resourcesEnabled(room)||player.energy>=energyCost);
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
  if(!outgoing.length&&aim!==sentAim&&now-lastAim>=50){
    send({type:'aim',angle:aim,round:room.round});
    lastAim=now;sentAim=aim;
  }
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
    const t=p.target,pos=sampleMotion(p.motion??[],now-remoteDelay);
    const nextX=pos?pos.x:t.x,nextY=pos?pos.y:t.y;
    const x=nextX-p.x,y=nextY-p.y;
    p.x=nextX;p.y=nextY;
    p.dodge=pos?pos.dodge:null;
    p.facing=p.dodge&&Math.abs(p.dodge.x)>.05?Math.sign(p.dodge.x):t.facing;
    p.vx=x/(dt||1);p.vy=y/(dt||1);
    p.walk+=Math.hypot(x,y)*.085;
    if(Number.isFinite(p.aimTarget))p.aimView=smoothAngle(p.aimView,p.aimTarget,dt);
  }
  c.fillStyle='#090d16';c.fillRect(0,0,innerWidth,innerHeight);
  c.save();
  c.translate(innerWidth/2,innerHeight/2);
  const overview=room&&!room.stage&&(room.prep||$('overview').getAttribute('aria-pressed')==='true');
  const panel=overview?(room.prep?$('prep').offsetHeight:60):0;
  const scale=overview?Math.max(.06,Math.min(innerWidth/2800,(innerHeight-115-panel)/2800)):
    room?cameraScale():.64;
  c.scale(scale,scale);
  const camera=room?.ffa&&!player.hp&&!room.result?
    [...actors.values()].find(p=>p.hp)||player:player;
  const cameraGoal=boundCamera(camera,innerWidth,innerHeight,scale,cameraBounds);
  followCamera(viewCamera,cameraGoal,dt,overview||cameraTarget!==camera);
  Object.assign(viewCamera,boundCamera(viewCamera,innerWidth,innerHeight,scale,cameraBounds));
  cameraTarget=camera;
  screenCamera={x:overview?0:viewCamera.x,y:overview?0:viewCamera.y,scale,offset:overview?(65-panel)/2:0};
  mouseAim();
  if(overview)c.translate(0,(65-panel)/2/scale);
  else if(room)c.translate(-viewCamera.x,-viewCamera.y);
  c.save();
  c.scale(worldScale,worldScale);
  c.drawImage(map,-900,-900,1800,1800);
  drawGates(c);drawFires(c,now/1000);
  c.restore();
  room?.effects?.ground(c,now);
  if(room){
    drawSanctum(c,now/1000);
    drawWalls(c);
    drawFountain(c,now/1000);
    if(room.stage){
      c.restore();
      c.fillStyle='#05091370';
      c.fillRect(0,0,innerWidth,innerHeight);
      c.save();
      c.translate(innerWidth/2,innerHeight*.42);
      const zoom=Math.min(2,innerHeight/350);
      c.scale(zoom,zoom);
      c.translate(-player.x,-player.y);
      drawPlayer(c,player);
      c.restore();
      requestAnimationFrame(frame);
      return;
    }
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
    drawHeap(c,pile);
    c.fillStyle='#ffe8ae';c.font='16px "Russo One",Arial,sans-serif';c.fillText('×'+pile.amount,pile.x+15,pile.y-10);
  }
  if(!overview)for(const p of actors.values())if(p.hp){
    const kind=p===player?'player':p.ally?'ally':'enemy';
    if(art.shadows)drawFootShadow(c,p);
    drawTeamMarker(c,p,kind,now/1000);
  }
  for(const p of [...actors.values()].sort((a,b)=>a.y-b.y)){
    const angle=p===player?aim:(Number.isFinite(p.aimView)?p.aimView:(p.target.aim??0));
    if(!p.dodge)p.facing=Math.cos(angle)<0?-1:1;
    c.save();
    if(p.skeleton){
      const u=p.target,time=now/1000;
      drawSkeleton(c,{...p,type:infantry,pace:1,holding:u.holding,facing:u.facing,
        lastStrike:time-.28+u.strike,lunge:u.charge==null?null:{charge:u.charge}},time);
    }
    const pose=p.skeleton?null:drawReaction(c,p,now,drawPlayer);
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
      drawBow(c,{id:'bow'},charge>0?charge:null);
      c.restore();
      if(charge&&!overview)drawBowCharge(c,p,charge,minimumDraw,46,1.6);
    }
    c.restore();
    if(!p.hp||overview)continue;
    const resourceHud=p===player&&(room.dev||room.solo);
    p.hudAlpha=hudOpacity(p.hudAlpha,hudObscured(p,actors.values(),scale,resourceHud),dt);
    c.save();
    c.globalAlpha*=p.hudAlpha;
    c.translate(p.x,p.y-48-hudOffset(resourceHud)/scale);
    c.scale(1/scale,1/scale);
    c.scale(hudSize,hudSize);
    if(p===player&&(room.dev||room.solo))drawResourceFrame(c);
    drawHealth(c,p,now,p===player);
    if(p===player&&(room.dev||room.solo))drawTrainingResources(c,p);
    c.restore();
    c.save();
    c.translate(p.x,p.y+45/scale);
    c.scale(1/scale,1/scale);
    c.textAlign='center';c.font='12px "Russo One",Arial,sans-serif';
    c.fillStyle=p.ally?'#a5ffca':p.copy||p.skeleton?'#ffd8a0':colors[p.id];c.strokeStyle='#080c15';c.lineWidth=4;
    const label=p.target.name+(p===player?' · Вы':'');
    c.strokeText(label,0,0);c.fillText(label,0,0);
    c.restore();
  }
  if(room?.pickups?.length){
    room.pickups=room.pickups.filter(p=>now-p.start<1200);
    for(const p of room.pickups)drawPickup(c,p,actors.get(p.id),(now-p.start)/1000,scale);
  }
  for(const a of room?.arrows?.values()??[]){
    const tip=arrowTip(a,now);
    drawArrow(c,{...a,x:tip.x-22*a.nx,y:tip.y+8-22*a.ny});
  }
  room?.effects?.air(c,now);
  for(const p of actors.values())drawDamage(c,p,now,scale);
  c.restore();
  for(const p of actors.values()){
    if(p===camera||!p.hp)continue;
    const x=(p.x-screenCamera.x)*scale,y=(p.y-screenCamera.y)*scale+screenCamera.offset;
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
