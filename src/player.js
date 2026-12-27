import { TAU, arena } from './arena.js';
import { settings } from './settings.js';
import { sfx } from './audio.js';
import { createFear } from './fear.js';
import { playerHitbox } from './units/hitbox.js';
import playerTextureUrl from '../art/hero/player-texture.png';

const HURT_FADE=.18;

export const player = {
  maxHp:100,armor:0,haste:0,damageBonus:0,
  fearMeter:createFear(),
  x:0,y:0,vx:0,vy:0,radius:30,speed:186,facing:1,walk:0,hp:100,hurtFlash:0,devInvincible:false,
  hurt(amount){
    if(!this.hp||amount<=0||this.devInvincible)return;
    const before=this.hp;
    const guard=this.still>=.6?Math.min(75,this.traits?.guard||0):0;
    this.hp=Math.max(0,this.hp-Math.max(1,Math.round(amount*(1-this.armor/100)*(1-guard/100)*(this.shieldTime>0?.5:1))));
    this.fearMeter.damage(before,this.hp);
    this.hurtFlash=.32;
    this.showHealth();
    sfx.heroHurt();
    if(!this.hp)sfx.defeat();
  },
  showHealth(){
    const bar=document.querySelector('.bar');
    bar.textContent=this.devInvincible?'∞ / ∞':`${this.hp} / ${this.maxHp}`;
    bar.style.setProperty('--hp',`${this.devInvincible?100:100*this.hp/this.maxHp}%`);
  }
};
export function movePlayer(x,y,dt){
  const norm=Math.max(1,Math.hypot(x,y));
  const p=player, blend=1-Math.exp(-24*dt);
  p.vx+=(p.speed*x/norm-p.vx)*blend;
  p.vy+=(p.speed*y/norm-p.vy)*blend;
  if(Math.abs(x)>.05)p.facing=Math.sign(x);
  p.x+=dt*p.vx;p.y+=dt*p.vy;
  arena.confine(p);
  p.walk+=Math.hypot(p.vx,p.vy)*dt*.085;
}

const ink={'#':'#0b0d22',d:'#29223b',b:'#734135',h:'#e49455',
  s:'#c77250',f:'#ffbe82',q:'#88634d',t:'#e6c693',w:'#f8ffff',c:'#45efef'};

// Paint at native resolution so adjacent pixels share exact edges at any zoom.
export function makeSprite(rows,palette=ink){
  const sprite=document.createElement('canvas');
  sprite.width=rows[0].length;
  sprite.height=rows.length;
  const pen=sprite.getContext('2d');
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++)if(palette[row[x]]){
      pen.fillStyle=palette[row[x]];
      pen.fillRect(x,y,1,1);
    }
  });
  return sprite;
}
// Tinted copies let us flash a hit target red without touching the background.
export function makeTintedSprite(source,color='rgba(255,44,54,.78)'){
  const sprite=document.createElement('canvas');
  sprite.width=source.width;sprite.height=source.height;
  const pen=sprite.getContext('2d');
  pen.drawImage(source,0,0);
  pen.globalCompositeOperation='source-atop';
  pen.fillStyle=color;
  pen.fillRect(0,0,sprite.width,sprite.height);
  return sprite;
}
const hat=[
  '.......oo.....',
  '......oPPo....',
  '......oPpo....',
  '......oRo.....',
  '.....oRrRo....',
  '....oRrRRRo...',
  '...oRrRRRRRo..',
  '..oRRrRRRRRRo.',
  '.oWWWWWWWWWWWo',
  '.owwWWwwWWwwwo'
];
const hatSprite=makeSprite(hat,{o:'#0b0d22',r:'#e84353',R:'#c0203a',P:'#fff6db',p:'#d8c39e',W:'#f3f6fb',w:'#b3c1d3'});
const hatHurt=makeTintedSprite(hatSprite);

// A cozy, floating cloak silhouette: no visible arms or legs.
const cloak={...ink,r:'#e87578',m:'#c85d72',v:'#705477',g:'#ffcf83',l:'#fff1d3'};
const body=makeSprite([
  '    ##  ##    ',
  '   #bh##bb#   ',
  '  #bhhhbbbb#  ',
  ' #bhhbbdbbbbd#',
  ' #bbdddbdddd# ',
  ' #ddd##d##### ',
  ' #dd#cc##cc## ',
  '  #d#ww##ww#  ',
  '  #d########  ',
  '  ##mrrrrrm#  ',
  ' #rrmmrrmvm#  ',
  ' #mmrvglgvrm# ',
  ' #mrvvvgvmrm# ',
  ' #mrvmv#vmvm# ',
  '#mmvmmv#vmmv# ',
  '#mvmmv##vmvv# ',
  '#vvv##tt##vv# ',
  ' #vvvttttvv#  ',
  '  ##vvvvvv##  '
],cloak);
const bodyHurt=makeTintedSprite(body);
const playerTexture=new Image();
let playerTextureHurt=null;
playerTexture.onload=()=>{playerTextureHurt=makeTintedSprite(playerTexture)};
playerTexture.src=playerTextureUrl;
export function playerStep(p){
  return Math.sin(p.walk)*Math.min(1,Math.hypot(p.vx,p.vy)/p.speed);
}
function drawHero(c,step,hurt){
  const bob=-.55*Math.abs(step);
  if(playerTexture.complete&&playerTexture.naturalWidth){
    c.drawImage(hurt&&playerTextureHurt?playerTextureHurt:playerTexture,-7,bob-11,14,19);
  }else c.drawImage(hurt?bodyHurt:body,-7,bob-11);
  if(settings.snowEnabled)c.drawImage(hurt?hatHurt:hatSprite,-7,bob-14);
}

export const characterPixel=4.5;
export const characterHeight=78;
export function drawPlayer(c,p=player){
  c.save();c.translate(p.x,p.y);
  if(p.dodge){
    c.save();c.rotate(Math.atan2(p.dodge.y,p.dodge.x));
    c.fillStyle='#91ffe9aa';
    for(const y of [-18,0,18])c.fillRect(y?-68:-90,y,y?45:67,4);
    c.restore();
  }
  c.fillStyle='#060e1b99';c.beginPath();c.ellipse(0,28,24,8,0,0,TAU);c.fill();
  const step=playerStep(p);
  const pixel=73/(settings.snowEnabled?22:19);
  c.translate(0,34-8*pixel);
  c.scale(p.facing*pixel,pixel);
  // A soft side-to-side lean gives the floating cloak a little life while moving.
  c.rotate(step*.045);
  c.translate(step*.28,0);
  c.imageSmoothingEnabled=false;
  drawHero(c,step,false);
  const flash=Math.min(1,p.hurtFlash/HURT_FADE);
  if(flash>0){
    c.save();
    c.globalAlpha=flash;
    drawHero(c,step,true);
    c.restore();
  }
  c.fillStyle='#ff304033';
  c.fillRect(-playerHitbox.halfWidth,playerHitbox.offsetY-playerHitbox.halfHeight,
    playerHitbox.halfWidth*2,playerHitbox.halfHeight*2);
  c.strokeStyle='#ff4055dd';
  c.lineWidth=2;
  c.strokeRect(-playerHitbox.halfWidth,playerHitbox.offsetY-playerHitbox.halfHeight,
    playerHitbox.halfWidth*2,playerHitbox.halfHeight*2);
  c.restore();
}
