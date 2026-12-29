import { TAU, worldScale, arena, buildArena, drawGates, drawFires,drawPitShadow } from './arena.js';
import { buildTown } from './town.js';
import { buildings } from './districts.js';
import { player, movePlayer, drawPlayer } from './player.js';
import {updateSkills,drawSkills} from './progression/skills.js';
import {startDodge,stepDodge} from './mobility.js';
import { strike, updateAttack, drawAttack, cancelAim, resetAttack, interruptAttack, setDevPunch, recovering, isBowEquipped, beginDraw, aimDraw, releaseDraw } from './weapons.js';
import {createMarket} from './market.js';
import {drawMarketLight} from './marketFocus.js';
import { dummy } from './practice.js';
import { sfx } from './audio.js';
import { createBattle, createPracticeBattle, drawFearMark, fearFace } from './enemies.js';
import {createFear} from './fear.js';
import { blood } from './blood.js';
import {boneCurrency} from './boneCurrency.js';
import { createUpgradeWheel } from './upgrades.js';
import { settings, setSnowEnabled, setSoundEnabled } from './settings.js';
import {configureUnits} from './units/catalog.js';
import {createAllies} from './allies.js';
import {configureWeapons} from './armory.js';
import {createArmory} from './armoryMenu.js';
import {createTalents} from './progression/editor.js';

const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const foreground=document.querySelector('#foreground'),front=foreground.getContext('2d');
const menu=document.querySelector('#paused');
let devAuthorized=false;
const townPanel=document.querySelector('#town-panel');
const enemyCount=document.querySelector('#enemy-count');
const start=document.querySelector('#start');
const hud=document.querySelector('#hud');
document.querySelector('#fear-icon').src=fearFace.toDataURL();
const practice=document.querySelector('#practice');
const settingsButton=document.querySelector('#settings');
const settingsMenu=document.querySelector('#settings-menu');
const snowToggle=document.querySelector('#snow-toggle');
const soundToggle=document.querySelector('#sound-toggle');
let practiceAllies=null,practiceAlliesAvailable=false,practiceArchersAutonomous=true;
const boneHud=document.querySelector('.bones');
const boneCount=document.querySelector('#bone-count');
const fpsValue=document.querySelector('#fps-value');
const devButton=document.querySelector('#dev-fist');
const devMenu=document.querySelector('#dev-menu');
const devToggle=document.querySelector('#dev-toggle');
const devOptions=document.querySelector('#dev-options');
let mode=null,battle=null,overview=false,shownBones=-1;
import {drawSkeletonStats} from './units/debug.js';
let skeletonStats=null;
let fpsAverage=60,fpsElapsed=0,sceneDirty=true;
sfx.enabled=settings.soundEnabled;
function setDevMode(enabled){
  if(!devAuthorized)return;
  devButton.classList.toggle('active',enabled);
  devToggle.setAttribute('aria-pressed',String(enabled));
  devToggle.textContent=enabled?'Отключить DEV в забеге':'Включить DEV в забеге';
  devOptions.hidden=!enabled;
  const active=name=>enabled&&devOptions.elements.namedItem(name).checked;
  setDevPunch(active('punch'));
  boneCurrency.unlimited=mode==='arena'&&active('bones');
  talents.setUnlimited(mode==='arena'&&active('points'));
  syncBoneHud();
  player.devInvincible=active('invincible');
  if(player.devInvincible)player.hurtFlash=0;
  document.querySelector('#fps').hidden=!active('fps');
  market.setDevStats(active('stats'));
  const display=[...devOptions.querySelectorAll('#dev-skeletons input')].filter(i=>active(i.name));
  skeletonStats=display.length?new Set(display.map(i=>i.name)):null;
  player.showHealth();
}
function syncBoneHud(){
  const balance=boneCurrency.unlimited?Infinity:boneCurrency.collected;
  if(shownBones===balance)return;
  const gained=shownBones>=0&&Number.isFinite(balance)&&balance>shownBones;
  shownBones=balance;
  boneCount.textContent=boneCurrency.unlimited?'∞':balance;
  if(gained){
    boneCount.classList.remove('pop');
    void boneCount.offsetWidth;
    boneCount.classList.add('pop');
  }
}

function syncSettings(){
  snowToggle.setAttribute('aria-checked',String(settings.snowEnabled));
  soundToggle.setAttribute('aria-checked',String(settings.soundEnabled));
}
function openSettings(){clearInput();settingsMenu.showModal()}
settingsButton.onclick=openSettings;
document.querySelector('#start-settings').onclick=openSettings;
document.querySelector('#pause-settings').onclick=openSettings;
document.querySelector('#settings-close').onclick=()=>settingsMenu.close();
soundToggle.onclick=()=>{
  setSoundEnabled(!settings.soundEnabled);
  sfx.enabled=settings.soundEnabled;
  syncSettings();
};
snowToggle.onclick=()=>{
  setSnowEnabled(!settings.snowEnabled);
  syncSettings();
};
syncSettings();
const hint=document.querySelector('#hint');
const mapImage=buildArena();
const town=buildTown(ctx);
document.querySelector('#town-info').onclick=()=>{
  if(mode!=='arena')return;
  clearInput();
  const rows=document.querySelector('#town-counts');
  rows.replaceChildren();
  for(const [role,count] of Object.entries(town.counts())){
    const entry=document.createElement('div');
    entry.style.setProperty('--roof',buildings[role].color);
    const label=document.createElement('dt');
    label.textContent=buildings[role].name;
    const value=document.createElement('dd');
    value.textContent=count;
    entry.append(label,value);
    rows.append(entry);
  }
  const changing=town.houses.filter(h=>h.construction).length;
  document.querySelector('#town-totals').textContent=
    `Всего: ${town.houses.length}${changing?` · Перестраивается: ${changing}`:''}`;
  townPanel.showModal();
};
const keys=new Set();
const dodgeButton=document.querySelector('#dodge');
let dodgeRequested=false;
dodgeButton.onclick=()=>{dodgeRequested=true};
const summonAlliesButton=document.querySelector('#summon-allies');
const archerModeButton=document.querySelector('#archer-mode');
function syncArcherMode(){
  archerModeButton.textContent=practiceArchersAutonomous?'Лучники: сами':'Лучники: за мной';
  archerModeButton.title=practiceArchersAutonomous
    ?'Лучники действуют самостоятельно. Нажмите, чтобы приказать им держаться рядом.'
    :'Лучники держатся рядом. Нажмите, чтобы вернуть самостоятельный режим.';
  archerModeButton.setAttribute('aria-pressed',String(practiceArchersAutonomous));
}
archerModeButton.onclick=()=>{
  practiceArchersAutonomous=!practiceArchersAutonomous;
  practiceAllies?.callArchers(!practiceArchersAutonomous);
  syncArcherMode();
};
summonAlliesButton.onclick=()=>{
  if(mode!=='practice'||!practiceAlliesAvailable||!player.hp)return;
  practiceAllies=createAllies(player);
  practiceAllies.callArchers(!practiceArchersAutonomous);
};
const talents=createTalents(player);
const wheel=createUpgradeWheel(document.querySelector('#upgrades'),talents);
boneCurrency.onCollect=()=>sfx.bonePickup();
const market=createMarket(player,boneCurrency,clearInput,syncBoneHud,blood);
const armory=createArmory({
  training:()=>mode==='practice',clearInput,
  refreshUnits(){
    if(mode!=='practice')return;
    resetAttack();
    configureUnits();
    practiceAlliesAvailable=true;
    practiceAllies=null;
    summonAlliesButton.disabled=!practiceAlliesAvailable;
    battle=createPracticeBattle(talents.kill);
  },
  stopDevPunch(){
    if(devToggle.getAttribute('aria-pressed')==='true'&&devOptions.elements.punch.checked){
      devOptions.elements.punch.checked=false;setDevMode(true);
    }
  }
});
const camera={x:0,y:0,zoom:1,target:1};
let stick=null,canvasBowPointer=null,mouseAimAngle=0,time=0,previous=performance.now(),width,height,dpr,shade;
let timeScale=1,wheelProgress=0;
// Keep the arena large in frame while reserving room outside every gate.
function minCameraZoom(){
  const screenWidth=width||window.innerWidth,screenHeight=height||window.innerHeight;
  // Frame the arena tightly, with enough apron to show queues beyond both end gates.
  const gateRadius=arena.radius+400;
  const fitScale=Math.min(screenWidth,screenHeight)/(2*gateRadius);
  const normalScale=Math.min(screenWidth,screenHeight)/1770;
  // The old minimum exposed too much of the map. Keep the farthest zoom twice closer.
  return Math.min(3.5,fitScale/normalScale*2);
}
const speedButton=document.querySelector('#speed');
const speedLabel=document.querySelector('#speed-label');
const editionChoice=document.querySelector('#edition-choice');
const passwordDialog=document.querySelector('#dev-password-dialog');
const passwordInput=document.querySelector('#dev-password');
const passwordError=document.querySelector('#dev-password-error');
const devEntry=document.querySelector('#dev-entry');
function syncDevAccess(){
  devButton.hidden=!devAuthorized;
  speedButton.hidden=!devAuthorized;
  document.querySelector('#start-dev').hidden=!devAuthorized;
  document.querySelector('#practice-kit').hidden=!devAuthorized;
  devEntry.classList.toggle('unlocked',devAuthorized);
  document.querySelector('#edition').textContent=devAuthorized?'DEV доступ открыт':'Обычная игра';
}
syncDevAccess();
function openDev(){
  if(!devAuthorized)return;
  clearInput();
  document.querySelector('#dev-run').hidden=!mode;
  document.querySelector('#dev-arena-options').hidden=mode!=='arena';
  devMenu.showModal();
}
{
devButton.onclick=openDev;
document.querySelector('#start-dev').onclick=openDev;
document.querySelector('#dev-close').onclick=()=>devMenu.close();
devToggle.onclick=()=>setDevMode(devToggle.getAttribute('aria-pressed')!=='true');
devOptions.onchange=()=>setDevMode(true);
speedButton.onclick=()=>setTimeScale(timeScale===1?2:1);
}

function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight;
  dpr=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  sceneDirty=true;
  if(camera){
    const min=minCameraZoom();
    camera.target=Math.max(camera.target,min);
  }
  const r=Math.hypot(width,height)/2;
  shade=ctx.createRadialGradient(width/2,height/2,r*.38,width/2,height/2,r);
  shade.addColorStop(0,'#03071300');shade.addColorStop(1,'#020510c9');
}
resize();
window.addEventListener('resize',resize);

function clearInput(){keys.clear();stick=null;canvasBowPointer=null;dodgeRequested=false;cancelAim()}
function pause(){
  if(!mode||!player.hp)return;
  clearInput();
  if(menu.open)menu.close();else menu.showModal();
}
document.querySelector('#pause').onclick=pause;
document.querySelector('#resume').onclick=pause;
function setTimeScale(scale){
  if(!devAuthorized)return;
  timeScale=scale;
  speedButton.setAttribute('aria-pressed',String(timeScale===2));
  speedButton.title=timeScale===2?'Вернуть обычную скорость':'Ускорить время ×2';
  speedButton.setAttribute('aria-label',speedButton.title);
  speedLabel.textContent=`×${timeScale}`;
}

function resetPosition(){
  setTimeScale(1);
  Object.assign(player,{x:0,y:0,vx:0,vy:0,facing:1,walk:0,dodge:null,dodgeCooldown:0});
  dodgeRequested=false;
  const zoom=mode==='practice'?1.65:mode==='arena'?minCameraZoom():mode?1:minCameraZoom();
  Object.assign(camera,{x:0,y:0,target:zoom,zoom});
  resetAttack();
  hint.style.opacity=1;
  overview=false;
}
function resetRun(){
  town.reset();
  enemyCount.textContent='0';
  wheel.reset();
  wheelProgress=0;
  setDevMode(false);
  sfx.reset();
  resetPosition();
  blood.reset();
  boneCurrency.reset();
  if(mode==='arena')boneCurrency.collected=5;
  shownBones=-1;
  syncBoneHud();
  boneHud.hidden=mode!=='arena';
  talents.reset(mode==='practice');
  player.hp=player.maxHp;player.hurtFlash=0;player.fearMeter=createFear();player.showHealth();
  configureUnits();
  practiceAlliesAvailable=mode==='practice';
  practiceAllies=null;
  summonAlliesButton.disabled=!practiceAlliesAvailable;
  archerModeButton.disabled=!practiceAlliesAvailable;
  practiceArchersAutonomous=true;
  syncArcherMode();
  battle=mode==='arena'?createBattle(town.houses,talents.kill):mode==='practice'?createPracticeBattle(talents.kill):null;
  configureWeapons();
  armory.reset();
  market.reset(mode==='arena'?battle:null);
  if(battle){
    overview=mode==='arena';
    camera.zoom=camera.target=minCameraZoom();
  }
  menu.classList.remove('defeat');
  menu.querySelector('h1').textContent='Пауза';
  document.querySelector('#reset').textContent='Вернуться в центр';
}
function showModes(){
  clearInput();
  sfx.stopAmbience();
  menu.close();
  mode=null;
  hud.hidden=true;
  resetRun();
  editionChoice.showModal();
}
document.querySelector('#ordinary-entry').onclick=()=>{
  setDevMode(false);
  devAuthorized=false;
  syncDevAccess();
  editionChoice.close();
  start.showModal();
};
devEntry.onclick=()=>{
  passwordInput.value='';
  passwordError.textContent='';
  editionChoice.close();
  passwordDialog.showModal();
  passwordInput.focus();
};
document.querySelector('#dev-password-form').onsubmit=e=>{
  e.preventDefault();
  if(passwordInput.value!=='1488'){
    passwordError.textContent='Неверный пароль. Попробуйте ещё раз.';
    passwordInput.select();
    return;
  }
  devAuthorized=true;
  syncDevAccess();
  passwordDialog.close();
  start.showModal();
};
document.querySelector('#dev-password-back').onclick=()=>{
  passwordDialog.close();
  editionChoice.showModal();
};
passwordDialog.oncancel=e=>{
  e.preventDefault();
  passwordDialog.close();
  editionChoice.showModal();
};
start.oncancel=e=>e.preventDefault();
for(const button of start.querySelectorAll('[data-mode]')){
  button.onclick=()=>{
    mode=button.dataset.mode;
    start.close();
    hud.hidden=false;
    practice.hidden=mode!=='practice';
    dummy.reset();
    resetRun();
    sfx.unlock();
    sfx.startRound(mode);
  };
}
document.querySelector('#back').onclick=showModes;
document.querySelector('#reset').onclick=()=>{
  if(player.hp)resetPosition();
  else{
    resetRun();
    if(mode)sfx.startRound(mode,{jingle:false});
  }
  menu.close();
};
menu.oncancel=e=>e.preventDefault();
showModes();
let shiftHeld=false;
function requestShift(){
  if(shiftHeld)return;
  shiftHeld=true;
  if(mode&&!document.querySelector('dialog[open]'))dodgeRequested=true;
}
window.addEventListener('keydown',e=>{
  if(townPanel.open)return;
  const isShift=e.code==='ShiftLeft'||e.code==='ShiftRight'||
    e.key==='Shift'||e.keyCode===16;
  if(isShift||e.code==='KeyF'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    if(mode&&!settingsMenu.open&&!devMenu?.open&&!talents.visible&&
       !armory.visible&&!market.visible&&!wheel.open&&!menu.open){
      e.preventDefault();
      if(!e.repeat){
        if(isShift)requestShift();else dodgeRequested=true;
      }
    }
    return;
  }
  if(armory.visible){
    if(e.code==='KeyQ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)armory.close();
    return;
  }
  if(!mode||settingsMenu.open||devMenu?.open||talents.visible)return;
  if(e.shiftKey&&/^(Key[WASD]|Arrow)/.test(e.code))requestShift();
  if(!e.shiftKey)shiftHeld=false;
  if(market.visible){
    if(e.code==='KeyQ'&&!e.repeat)market.close();
    return;
  }
    if(!wheel.open&&!menu.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
      e.code==='KeyQ'){
    if(mode==='practice'&&!devAuthorized)return;
    e.preventDefault();
    if(!e.repeat){if(mode==='practice')armory.open?.();else market.open()}
    return;
  }
  if(e.code==='KeyE'&&!menu.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    e.preventDefault();
    if(!e.repeat){clearInput();wheel.toggle()}
    return;
  }
  if(wheel.open)return;
  if(e.code==='Escape'){
    e.preventDefault();
    if(!e.repeat)pause();
  }else if(!menu.open&&!e.ctrlKey&&!e.altKey){
    if(e.code==='Space'){
      e.preventDefault();
      if(!e.repeat){
        if(isBowEquipped())beginDraw(mouseAimAngle);
        else strike();
      }
    }else if(e.code==='KeyR'&&mode==='practice')dummy.reset();
    else keys.add(e.code);
  }
},true);
window.addEventListener('keyup',e=>{
  if(e.key==='Shift'||e.code?.startsWith('Shift')||e.keyCode===16||!e.shiftKey)shiftHeld=false;
  keys.delete(e.code);
  if(e.code==='Space')releaseDraw(mouseAimAngle);
});
window.addEventListener('blur',()=>{shiftHeld=false;clearInput()});
function viewScale(){return Math.min(width,height)/1770*camera.zoom}
function projectedCamera(){
  const view=market.view(camera,viewScale(),width,height);
  if(market.atCamp&&!wheel.open)return view;
  const zoom=wheelProgress*wheelProgress*(3-2*wheelProgress);
  view.scale+=(Math.min(width*.94,height*.72,640)/465-view.scale)*zoom;
  view.x+=(player.x-view.x)*zoom;
  view.y+=(player.y-view.y)*zoom;
  view.amount*=1-zoom;
  return view;
}
function pointerAimAngle(e){
  const view=projectedCamera();
  const dx=e.clientX-width/2-(player.x-view.x)*view.scale;
  const dy=e.clientY-height/2-(player.y-view.y)*view.scale;
  return Math.atan2(dy,dx);
}
canvas.onpointerdown=e=>{
  if(e.pointerType==='mouse'&&e.button===0){
    mouseAimAngle=pointerAimAngle(e);
    if(isBowEquipped()){
      canvas.setPointerCapture(e.pointerId);
      canvasBowPointer=e.pointerId;
      beginDraw(mouseAimAngle);
    }else strike(mouseAimAngle);
    return;
  }
  if(stick||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
};
canvas.onpointermove=e=>{
  if(stick?.id===e.pointerId){
    const x=e.clientX-stick.x,y=e.clientY-stick.y;
    const scale=Math.max(42,Math.hypot(x,y));
    stick.dx=x/scale;stick.dy=y/scale;
    return;
  }
  if(e.pointerType==='mouse'){
    mouseAimAngle=pointerAimAngle(e);
    aimDraw(mouseAimAngle);
  }
};
canvas.onpointerup=e=>{
  if(canvasBowPointer!==e.pointerId)return;
  mouseAimAngle=pointerAimAngle(e);
  releaseDraw(mouseAimAngle);
  canvasBowPointer=null;
};
canvas.onpointercancel=()=>{canvasBowPointer=null;cancelAim()};
canvas.onlostpointercapture=e=>{if(stick?.id===e.pointerId)stick=null};
canvas.onwheel=e=>{
  e.preventDefault();
  overview=false;
  camera.target=Math.max(minCameraZoom(),Math.min(3.5,camera.target*Math.exp(-e.deltaY*.0015)));
};

function update(dt){
  time+=dt;
  if(!mode)return;
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+(stick?.dx||0);
  const y=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+(stick?.dy||0);
  if(x||y)hint.style.opacity=0;
  if(dodgeRequested&&startDodge(player,x||player.facing,y)){
    // Dodge is allowed to interrupt a charge/recovery instead of being ignored.
    interruptAttack();
    sfx.dodge();
  }
  dodgeRequested=false;
  if(stepDodge(player,dt))arena.confine(player);
  else if(recovering()){player.vx=0;player.vy=0}
  else movePlayer(x,y,dt);
  const label=player.dodgeCooldown>0?`${(Math.ceil(player.dodgeCooldown*10)/10).toFixed(1)} с`:'Shift/F';
  if(dodgeButton.firstElementChild.textContent!==label)dodgeButton.firstElementChild.textContent=label;
  dodgeButton.disabled=player.dodgeCooldown>0;
  market.resolveCollision();
  sfx.updateHeroFootsteps(dt,player,settings.snowEnabled);
  if(mode==='practice')dummy.update(dt);
  const attackTargets=battle
    ?mode==='practice'?[dummy,...battle.fighters]:battle.fighters
    :[dummy];
  updateAttack(dt,x,y,attackTargets);
  updateSkills(player,attackTargets,dt);
  if(battle){
    player.hurtFlash=Math.max(0,player.hurtFlash-dt);
    if(mode==='arena'&&player.archerCount&&!practiceAllies)practiceAllies=createAllies(player);
    practiceAllies?.update(dt,battle.fighters);
    if(mode==='arena')battle.update(dt,player,practiceAllies?.units??[],market.collectBones);
    else battle.update(dt,player);
    if(mode==='arena'){
      town.update(battle.round+Number(battle.cleared),dt);
      const living=String(battle.fighters.filter(u=>u.hp>0).length);
      if(enemyCount.textContent!==living)enemyCount.textContent=living;
      player.fearMeter.tick(dt);
      blood.update(dt,player);
      market.update(wheel.schoolId,dt);
      boneCurrency.update(dt,player,market.collectBones);
      market.syncFunds();
      syncBoneHud();
      if(overview&&battle.fighters.length){
        overview=false;
        camera.target=minCameraZoom();
      }
      if(!player.hp){
        wheel.reset();
        market.close();
        clearInput();
        menu.classList.add('defeat');
        menu.querySelector('h1').textContent='Поражение';
        document.querySelector('#reset').textContent='Начать заново';
        menu.showModal();
      }
    }
  }
  const blend=1-Math.exp(-10*dt);
  camera.zoom+=(camera.target-camera.zoom)*(1-Math.exp(-3*dt));
  // Keep most of the view inside the playable circle near the walls.
  camera.x+=(player.x-camera.x)*blend;
  camera.y+=(player.y-camera.y)*blend;
}
function drawOuterTownFade(c,focus,scale){
  c.save();
  const inner=arena.radius+120,outer=arena.radius+780;
  const fade=c.createRadialGradient(0,0,inner,0,0,outer);
  fade.addColorStop(0,'#060b1800');
  fade.addColorStop(.38,'#060b1830');
  fade.addColorStop(.76,'#060b18ad');
  fade.addColorStop(1,'#060b18fa');
  c.fillStyle=fade;
  c.fillRect(focus.x-width/(2*scale)-1,focus.y-height/(2*scale)-1,width/scale+2,height/scale+2);
  c.restore();
}

function render(){
  sceneDirty=false;
  const c=ctx;
  c.setTransform(dpr,0,0,dpr,0,0);
  c.fillStyle='#060b18';c.fillRect(0,0,width,height);
  c.save();
  const focus=projectedCamera(),scale=focus.scale;
  c.translate(width/2,height/2);c.scale(scale,scale);
  c.translate(-focus.x,-focus.y);
  c.save();c.scale(worldScale,worldScale);
  const halfW=width/(2*scale*worldScale),halfH=height/(2*scale*worldScale);
  const cx=focus.x/worldScale,cy=focus.y/worldScale;
  if(Math.hypot(Math.abs(cx)+halfW,Math.abs(cy)+halfH)>645){
    c.fillStyle=town.pattern;
    c.fillRect(cx-halfW-1,cy-halfH-1,halfW*2+2,halfH*2+2);
    town.drawHouses(c,cx,cy,halfW,halfH);
  }
  c.drawImage(mapImage,-900,-900,1800,1800);
  if(mode==='arena')drawPitShadow(c);
  drawGates(c,battle?.gates,battle?.mainGate);
  drawFires(c,time);
  for(let i=0;i<65;i++){
    const a=i*2.4+time*.012,r=70+(i*571)%350;
    c.globalAlpha=.32+.3*Math.sin(time*1.7+i);
    c.fillStyle='#ffe79f';
    c.fillRect(Math.cos(a)*r,Math.sin(a)*r+6*Math.cos(i+time),2,2);
  }
  c.globalAlpha=1;
  c.restore();
  if(mode==='arena'){
    battle.drawOutside(c,focus,width/(2*scale),height/(2*scale),devAuthorized&&skeletonStats);
    drawOuterTownFade(c,focus,scale);
  }
  const useFront=mode==='arena'&&market.inFront;
  foreground.hidden=!useFront;
  if(mode){
    if(mode==='arena'){
      blood.drawGround(c);
      boneCurrency.drawGround(c);
    }
    battle?.draw(c,scale);
    practiceAllies?.draw(c,scale);
    drawMarketLight(c,focus.amount,time,focus,scale,width,height);
    if(mode==='arena')market.draw(c,time,scale);
    if(mode==='practice')dummy.draw(c);
    drawSkills(c,player);
    // Counter goods are DOM buttons. Draw the hero above them at the same world transform.
    if(useFront){
      if(foreground.width!==canvas.width||foreground.height!==canvas.height){
        foreground.width=canvas.width;foreground.height=canvas.height;
      }
      front.resetTransform();
      front.clearRect(0,0,foreground.width,foreground.height);
      front.setTransform(c.getTransform());
    }
    const actors=useFront?front:c;
    drawPlayer(actors);
    if(player.fearMeter.scared)drawFearMark(actors,player,scale,time);
    drawAttack(actors);
    if(mode==='arena'){
      blood.draw(actors,scale);
      boneCurrency.draw(actors,scale);
      battle.loot.draw(actors,player,scale);
    }
    if(mode==='practice')dummy.drawFeedback(c,scale);
    if(devAuthorized&&skeletonStats&&battle)drawSkeletonStats(actors,battle.fighters,scale,skeletonStats);
  }
  c.restore();
  c.fillStyle=shade;c.fillRect(0,0,width,height);
  if(stick){
    c.strokeStyle='#fff2cc88';c.lineWidth=2;
    c.beginPath();c.arc(stick.x,stick.y,42,0,TAU);c.stroke();
    c.fillStyle='#fff2cc88';
    c.beginPath();c.arc(stick.x+stick.dx*42,stick.y+stick.dy*42,14,0,TAU);c.fill();
  }
}
function frame(now){
  const realDt=Math.max(0,(now-previous)/1000);
  const dt=Math.min(.05,realDt)*timeScale;
  previous=now;
  if(realDt>0){
    fpsAverage+=(Math.min(120,1/realDt)-fpsAverage)*(1-Math.exp(-realDt*2.4));
    fpsElapsed+=realDt;
    if(fpsElapsed>=.2){
      fpsValue.textContent=String(Math.round(fpsAverage));
      document.querySelector('#fps').classList.toggle('low',fpsAverage<45);
      fpsElapsed%=.2;
    }
  }
  const inspecting=wheel.open||market.visible;
  if(!menu.open&&!townPanel.open&&!settingsMenu.open&&!devMenu?.open&&!talents.visible&&!armory.visible){
    if(!inspecting)market.updateCamera(Math.min(realDt,.05));
    if(inspecting||wheelProgress>0){
      const start=wheelProgress,target=inspecting?1:0;
      if(start!==target){
        const delta=Math.min(realDt/.2,Math.abs(target-start));
        wheelProgress+=Math.sign(target-start)*delta;
        sceneDirty=true;
        const slowDt=.2*delta*(1-(start+wheelProgress)/2)*timeScale;
        if(slowDt>0)update(slowDt);
      }else if(target===0)update(dt);
    }else update(dt);
  }
  // Once the wheel finishes opening, its HTML overlay is animated independently.
  // Keep the paused canvas as a single still frame instead of repainting the arena.
  if(!inspecting||wheelProgress<1||sceneDirty)render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
