import { TAU, worldScale, arena, buildArena, drawGates, drawFires,drawPitShadow } from './arena.js';
import { player, movePlayer, drawPlayer } from './player.js';
import {updateSkills,drawSkills} from './progression/skills.js';
import {startDodge,stepDodge} from './mobility.js';
import { strike, updateAttack, drawAttack, cancelAim, resetAttack, interruptAttack, setDevPunch, recovering, isBowEquipped, beginDraw, aimDraw, releaseDraw } from './weapons.js';
import { dummy } from './practice.js';
import { sfx } from './audio.js';
import {createFear} from './fear.js';
import { createUpgradeWheel } from './upgrades.js';
import { settings, setSnowEnabled, setSoundEnabled } from './settings.js';
import {configureUnits} from './units/catalog.js';
import {createAllies} from './allies.js';
import {configureWeapons} from './armory.js';
import {createArmory} from './armoryMenu.js';
import {createTalents} from './progression/editor.js';

const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const menu=document.querySelector('#paused');
let devAuthorized=false;
let showHitboxes=false;
const start=document.querySelector('#start');
const hud=document.querySelector('#hud');
const practice=document.querySelector('#practice');
const settingsButton=document.querySelector('#settings');
const settingsMenu=document.querySelector('#settings-menu');
const snowToggle=document.querySelector('#snow-toggle');
const soundToggle=document.querySelector('#sound-toggle');
let practiceAllies=null,practiceAlliesAvailable=false,practiceArchersAutonomous=true;
const fpsValue=document.querySelector('#fps-value');
const devButton=document.querySelector('#dev-fist');
const devMenu=document.querySelector('#dev-menu');
const devToggle=document.querySelector('#dev-toggle');
const devOptions=document.querySelector('#dev-options');
let mode=null;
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
  showHitboxes=active('hitboxes');
  player.devInvincible=active('invincible');
  if(player.devInvincible)player.hurtFlash=0;
  document.querySelector('#fps').hidden=!active('fps');
  player.showHealth();
  sceneDirty=true;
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
const armory=createArmory({
  training:()=>mode==='practice',clearInput,
  refreshUnits(){
    if(mode!=='practice')return;
    resetAttack();
    configureUnits();
    practiceAlliesAvailable=true;
    practiceAllies=null;
    summonAlliesButton.disabled=!practiceAlliesAvailable;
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
}
function resetRun(){
  wheel.reset();
  wheelProgress=0;
  setDevMode(false);
  sfx.reset();
  resetPosition();
  talents.reset(true);
  player.hp=player.maxHp;player.hurtFlash=0;player.fearMeter=createFear();player.showHealth();
  configureUnits();
  practiceAlliesAvailable=mode==='practice';
  practiceAllies=null;
  summonAlliesButton.disabled=!practiceAlliesAvailable;
  archerModeButton.disabled=!practiceAlliesAvailable;
  practiceArchersAutonomous=true;
  syncArcherMode();
  configureWeapons();
  armory.reset();
  sceneDirty=true;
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
  const isShift=e.code==='ShiftLeft'||e.code==='ShiftRight'||
    e.key==='Shift'||e.keyCode===16;
  if(isShift||e.code==='KeyF'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    if(mode&&!settingsMenu.open&&!devMenu?.open&&!talents.visible&&
       !armory.visible&&!wheel.open&&!menu.open){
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
  if(!wheel.open&&!menu.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
      e.code==='KeyQ'){
    if(mode!=='practice'||!devAuthorized)return;
    e.preventDefault();
    if(!e.repeat)armory.open?.();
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
  const view={scale:viewScale(),amount:0,x:camera.x,y:camera.y};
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
  sfx.updateHeroFootsteps(dt,player,settings.snowEnabled);
  if(mode==='practice')dummy.update(dt);
  const attackTargets=mode==='practice'?[dummy]:[];
  updateAttack(dt,x,y,attackTargets);
  updateSkills(player,attackTargets,dt);
  player.hurtFlash=Math.max(0,player.hurtFlash-dt);
  if(player.archerCount&&!practiceAllies)practiceAllies=createAllies(player);
  practiceAllies?.update(dt,[]);
  const blend=1-Math.exp(-10*dt);
  camera.zoom+=(camera.target-camera.zoom)*(1-Math.exp(-3*dt));
  // Keep most of the view inside the playable circle near the walls.
  camera.x+=(player.x-camera.x)*blend;
  camera.y+=(player.y-camera.y)*blend;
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
  c.drawImage(mapImage,-900,-900,1800,1800);
  if(mode==='arena')drawPitShadow(c);
  drawGates(c);
  drawFires(c,time);
  for(let i=0;i<65;i++){
    const a=i*2.4+time*.012,r=70+(i*571)%350;
    c.globalAlpha=.32+.3*Math.sin(time*1.7+i);
    c.fillStyle='#ffe79f';
    c.fillRect(Math.cos(a)*r,Math.sin(a)*r+6*Math.cos(i+time),2,2);
  }
  c.globalAlpha=1;
  c.restore();
  if(mode){
    practiceAllies?.draw(c,scale);
    if(mode==='practice')dummy.draw(c);
    drawSkills(c,player);
    drawPlayer(c);
    if(showHitboxes){
      const clone={...player,x:player.x+78,y:player.y,vx:0,vy:0,walk:0,dodge:null,hurtFlash:0};
      drawPlayer(c,clone);
      const drawHitbox=(x,y,radius,color)=>{
        c.save();
        c.beginPath();
        c.arc(x,y,radius,0,TAU);
        c.fillStyle=color+'30';
        c.fill();
        c.setLineDash([]);
        c.strokeStyle='#07111ddd';
        c.lineWidth=5/scale;
        c.stroke();
        c.strokeStyle=color;
        c.lineWidth=3/scale;
        c.setLineDash([6/scale,3/scale]);
        c.stroke();
        c.restore();
      };
      drawHitbox(player.x,player.y,player.radius,'#55eaff');
      drawHitbox(clone.x,clone.y,clone.radius,'#ffcf66');
      if(mode==='practice')drawHitbox(dummy.x,dummy.y,dummy.radius,'#ff647c');
      for(const ally of practiceAllies?.units??[]){
        if(ally.hp>0)drawHitbox(ally.x,ally.y,ally.radius,'#70f0a9');
      }
    }
    drawAttack(c);
    if(mode==='practice')dummy.drawFeedback(c,scale);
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
  const inspecting=wheel.open;
  if(!menu.open&&!settingsMenu.open&&!devMenu?.open&&!talents.visible&&!armory.visible){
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
