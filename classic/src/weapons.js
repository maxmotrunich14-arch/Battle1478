import { player,playerStep,characterPixel } from './player.js';
import { sfx } from './audio.js';
import {items} from './weapons/catalog.js';
import {attackStats,talentDamage} from './progression/model.js';
import {weaponHit} from './progression/specialties.js';
import {sketch} from './itemArt.js';
import {createGearCombat,drawWeaponAttack,impact as resolveGear} from './gearCombat.js';
import {drawFist} from './weapons/visuals/fist.js';
const gear=createGearCombat(player);
let equipped=null,attack=null;
export function equipWeapon(item){
  if(equipped?.id!==item.id)resetAttack();
  equipped=item;
  Object.assign(punch,{minDamage:fist.damage[0],maxDamage:fist.damage[1],reach:fist.reach,radius:fist.radius});
  attackButton.querySelector('svg').outerHTML=sketch(item.id);
  attackButton.title=item.attack?.visual==='bow'
    ?`${item.name} · удерживайте до половины заряда, наведитесь и отпустите; пробел — натянуть`
    :`${item.name} · ЛКМ или пробел`;
  attackButton.setAttribute('aria-label',attackButton.title);
}
export function recovering(){return gear.sad}

const attackButton=document.querySelector('#attack');
const fist=items.fist;
export const punch={duration:fist.duration,elapsed:fist.duration,direction:0,
  minDamage:fist.damage[0],maxDamage:fist.damage[1],reach:fist.reach,radius:fist.radius};
let heading=0,aim=null,devPunch=false,bowActive=false,bowHeld=false;
const reach=()=>punch.reach+(devPunch?105:0);
const radius=()=>punch.radius+(devPunch?72:0);
export function setDevPunch(enabled){devPunch=!!enabled}
export function isBowEquipped(){return !devPunch&&equipped?.attack?.visual==='bow'}
function faceAim(angle){player.facing=Math.cos(angle)<0?-1:1}
export function beginDraw(angle=heading){
  if(!isBowEquipped()||bowActive||punch.elapsed<punch.duration||gear.sad)return false;
  attack=attackStats(equipped,player);
  punch.duration=attack.duration;
  punch.elapsed=0;punch.direction=angle;
  faceAim(angle);
  bowActive=true;bowHeld=true;
  attackButton.classList.add('busy');
  attackButton.classList.add('bow-drawing');
  attackButton.style.setProperty('--draw-progress','0deg');
  return true;
}
export function aimDraw(angle){
  if(!bowActive)return;
  punch.direction=angle;
  faceAim(angle);
}
export function releaseDraw(angle=heading){
  if(!bowActive||!bowHeld)return false;
  const minimum=attack?.attack?.projectile?.minCharge??.5;
  if(punch.elapsed/punch.duration<minimum){
    resetAttack();
    return false;
  }
  punch.direction=angle;
  faceAim(angle);
  bowHeld=false;
  return true;
}

export function strike(angle=heading){
  if(isBowEquipped()){
    if(beginDraw(angle))releaseDraw(angle);
    return;
  }
  if(punch.elapsed<punch.duration||gear.sad)return;
  attack=devPunch||equipped?.id==='fist'?null:equipped;
  if(attack)attack=attackStats(attack,player);
  punch.duration=attack?.duration??fist.duration/(1+player.haste/100);
  punch.direction=angle;
  punch.elapsed=0;
  if(attack?.attack?.visual!=='bow')sfx.swing(attack?.attack?.visual);
  attackButton.classList.add('busy');
}
export function cancelAim(){
  aim=null;
  if(bowActive)resetAttack();
}
export function resetAttack(){
  gear.reset();attack=null;
  clearAttackState();
}
export function interruptAttack(){
  // Dodge cancels an unfinished draw, but released arrows continue flying.
  gear.cancelCharge();
  attack=null;
  clearAttackState();
}
function clearAttackState(){
  bowActive=false;bowHeld=false;
  attackButton.classList.remove('bow-drawing');
  attackButton.style.removeProperty('--draw-progress');
  heading=0;aim=null;
  punch.elapsed=punch.duration;punch.direction=0;
  attackButton.classList.remove('busy');
}
export function updateAttack(dt,x,y,targets){
  gear.update(dt,targets);
  if(x||y)heading=Math.atan2(y,x);
  if(bowActive){
    faceAim(punch.direction);
    if(bowHeld){
      punch.elapsed=Math.min(punch.duration,punch.elapsed+dt);
      attackButton.style.setProperty('--draw-progress',`${360*punch.elapsed/punch.duration}deg`);
      gear.drawString(dt,attack,punch.direction,true);
    }else{
      if(gear.drawString(dt,attack,punch.direction,false))sfx.shoot();
      bowActive=false;
      punch.elapsed=punch.duration;
      attackButton.classList.remove('busy');
      attackButton.classList.remove('bow-drawing');
      attackButton.style.removeProperty('--draw-progress');
    }
    return;
  }
  if(punch.elapsed>=punch.duration)return;
  const previous=punch.elapsed;
  punch.elapsed=Math.min(punch.duration,previous+dt);
  const facing=Math.cos(punch.direction);
  if(Math.abs(facing)>.01)player.facing=Math.sign(facing);
  // Resolve once, when the fist reaches full extension.
  const impactTime=punch.duration*Math.pow(.5,1/.68);
  if(attack?.attack?.mode==='projectile'){
    if(gear.drawString(dt,attack,punch.direction)){
      if(attack.attack.visual==='bow')sfx.shoot();
      punch.elapsed=punch.duration;
    }
  }else if(previous<impactTime&&punch.elapsed>=impactTime){
    if(attack)resolveGear(attack,player,punch.direction,targets);
    else{
      const damage=talentDamage(player,player.damageBonus+punch.minDamage+Math.floor(Math.random()*(punch.maxDamage-punch.minDamage+1)));
      for(const target of targets){
        const dx=target.x-player.x,dy=target.y-player.y;
        const forward=dx*facing+dy*Math.sin(punch.direction);
        const lateral=dy*facing-dx*Math.sin(punch.direction);
        const fistReach=reach(),fistRadius=radius();
        if(forward>0&&Math.hypot(forward-(fistReach-fist.radius),lateral)<=target.radius+fistRadius){
          weaponHit(player,target,damage,punch.direction,targets);
        }
      }
    }
  }
  if(punch.elapsed===punch.duration)attackButton.classList.remove('busy');
}
function aimAngle(e){
  const dx=e.clientX-aim.x,dy=e.clientY-aim.y;
  return Math.hypot(dx,dy)>8?Math.atan2(dy,dx):heading;
}
attackButton.onpointerdown=e=>{
  if(e.button!==0||aim)return;
  attackButton.setPointerCapture(e.pointerId);
  aim={id:e.pointerId,x:e.clientX,y:e.clientY,angle:heading};
  if(isBowEquipped())beginDraw(heading);
};
attackButton.onpointermove=e=>{
  if(aim?.id===e.pointerId){
    aim.angle=aimAngle(e);
    aimDraw(aim.angle);
  }
};
attackButton.onpointerup=e=>{
  if(aim?.id!==e.pointerId)return;
  if(isBowEquipped())releaseDraw(aimAngle(e));
  else strike(aimAngle(e));
  aim=null;
};
attackButton.onlostpointercapture=e=>{
  if(aim?.id===e.pointerId){
    if(isBowEquipped())releaseDraw(aim.angle);
    aim=null;
  }
};
attackButton.onclick=e=>{
  if(e.detail===0){
    if(isBowEquipped()){if(beginDraw())releaseDraw()}
    else strike();
  }
};

export function drawAttack(c){
  c.save();gear.draw(c);c.restore();
  if(bowActive&&bowHeld)drawBowCharge(c);
  const p=punch.elapsed/punch.duration;
  const held=!devPunch&&equipped?.attack;
  if(!aim&&p>=1&&!held)return;
  c.save();c.translate(player.x,player.y);
  c.imageSmoothingEnabled=false;
  const step=playerStep(player);
  c.translate(0,-.8*characterPixel*Math.abs(step));
  const fistReach=reach(),fistScale=devPunch?2.4:1;
  if(bowActive){
    c.rotate(punch.direction);
    c.scale(1,Math.cos(punch.direction)<0?-1:1);
    drawWeaponAttack(c,attack,Math.min(1,p));
  }else if(p>=1&&held){
    if(aim){
      c.rotate(aim.angle);c.scale(1,Math.cos(aim.angle)<0?-1:1);
    }else{
      c.scale(player.facing,1);
      c.rotate(.07*step);
      if(held.visual==='bow'){
        c.translate(9,5);c.rotate(.18);c.scale(.86,.86);
      }
    }
    drawWeaponAttack(c,equipped,null);
  }else if(p<1){
    c.rotate(punch.direction);
    if(attack){c.scale(1,Math.cos(punch.direction)<0?-1:1);drawWeaponAttack(c,attack,p);c.restore();return}
    const ease=t=>t*t*(3-2*t);
    const anticipation=p<.12?Math.sin(Math.PI*p/.12):0;
    const extension=p<.12?0:p<.39?ease((p-.12)/.27):1-ease((p-.39)/.61);
    const x=23+extension*(fistReach-41)-anticipation*6;
    c.save();
    c.globalAlpha=extension;
    drawFist(c,x,0,fistScale,Math.cos(punch.direction)<0);
    c.restore();
    if(extension>.82){
      c.save();c.globalAlpha=extension*.5;
      c.strokeStyle='#fff3be';c.lineWidth=devPunch?9:5;
      c.beginPath();c.arc(0,0,x+29*fistScale,-.47,.47);c.stroke();
      c.restore();
    }
  }
  c.restore();
}

function drawBowCharge(c){
  const progress=Math.min(1,punch.elapsed/punch.duration);
  const minimum=attack?.attack?.projectile?.minCharge??.5;
  const x=player.x-25,y=player.y-62,width=50,height=7;
  c.save();
  c.fillStyle='#111625e8';c.fillRect(x,y,width,height);
  c.fillStyle='#f5d49a';c.fillRect(x,y,width,1);
  c.fillStyle=progress>.92?'#8affdb':'#75d8d7';
  c.fillRect(x+2,y+2,(width-4)*progress,height-4);
  c.fillStyle='#ffeab8';c.fillRect(x+width*minimum,y-2,2,height+4);
  c.fillStyle='#f5d49a';c.fillRect(x+width-1,y,1,height);
  c.restore();
}
