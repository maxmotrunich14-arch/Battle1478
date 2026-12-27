import {drawSpear} from './visuals/spear.js';
import {centeredSpriteRect,packSprite} from './pack.js';
import {drawBow} from './visuals/bow.js';
import {drawWhip} from './visuals/whip.js';
import {drawAura} from './visuals/aura.js';
import {drawArrow} from './visuals/arrow.js';
import {blade,drawBook} from './visuals/grip.js';
import {thrustExtension} from './visuals/thrust.js';

// Visuals are selected by definition key, never by weapon ID.
function drawHandheld(c,item,p){
  if(item.id!=='unit-standard')return blade(c,item,p);
  c.save();c.translate(27,9);
  c.rotate(p==null?-1.4:-1.4+1.65*Math.sin(Math.PI*p**.68));
  c.fillStyle='#aa7041';c.fillRect(-20,-4,98,8);
  c.fillStyle='#aa5bc7';c.fillRect(38,-29,36,25);
  c.fillStyle='#ffe197';c.fillRect(53,-21,6,9);
  c.restore();
}
function book(c,item,p){
  if(p!=null){c.save();drawAura(c,item,p);c.restore()}
  drawBook(c,item,p);
}
function stick(c,item,p){
  c.save();c.rotate(p==null?-.9:-1.1+2.2*p**.68);
  c.translate(item.reach*.72*thrustExtension(p),0);
  const image=packSprite('stick');
  if(image){
    c.rotate(Math.PI/2);
    const rect=centeredSpriteRect(10,item.reach-16);
    c.drawImage(image,rect.x,rect.y,rect.width,rect.height);
    c.restore();return;
  }
  c.fillStyle='#392332';c.fillRect(16,-6,item.reach-16,12);
  c.fillStyle='#af7243';c.fillRect(17,-4,item.reach-19,8);
  c.fillStyle='#f2c47c';c.fillRect(36,-4,item.reach-44,2);
  for(let i=0;i<3;i++)c.fillRect(23+i*5,-5,2,10);
  c.restore();
}
function orb(c,{x,y}){
  c.save();c.translate(x,y);
  c.fillStyle='#168cff66';c.fillRect(-12,-12,24,24);
  c.fillStyle='#28caff';c.fillRect(-8,-8,16,16);
  c.fillStyle='#e2ffff';c.fillRect(-4,-4,8,8);
  c.restore();
}
function staff(c,item,p){
  c.save();c.translate(20,8);c.rotate(p==null?-1.15:(p-1)*.55);
  c.fillStyle='#361f22';c.fillRect(-32,-5,88,10);
  c.fillStyle='#b67842';c.fillRect(-31,-3,86,5);
  c.fillStyle='#ffcf6b';c.fillRect(44,-8,7,16);
  orb(c,{x:61,y:0});c.restore();
}
const attackVisuals={stick,staff,sword:blade,spear:drawSpear,bow:drawBow,whip:drawWhip,aura:book,handheld:drawHandheld};
const projectileVisuals={arrow:drawArrow,orb};

export function drawWeaponAttack(c,item,progress){
  const key=item.attack?.visual;
  const draw=attackVisuals[key];
  if(!draw){console.error(`No attack visual registered for "${key}" (${item.id})`);return}
  draw(c,item,progress);
}

export function drawProjectile(c,projectile){
  const draw=projectileVisuals[projectile.visual];
  if(!draw){console.error(`No projectile visual registered for "${projectile.visual}"`);return}
  draw(c,projectile);
}
