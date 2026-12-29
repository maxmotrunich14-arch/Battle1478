import {isInsideAttackShape} from './weapons/targeting.js';
import {talentDamage} from './progression/model.js';
import {weaponHit} from './progression/specialties.js';
import {createProjectileRuntime} from './weapons/projectileRuntime.js';
import {applyWeaponEffects} from './weapons/effects.js';
export {drawWeaponAttack} from './weapons/visuals.js';

// Resolve one melee attack using the weapon's declared shape and hit effects.
export function impact(item,hero,angle,targets,random=Math.random){
  const [low,high]=item.damage;
  const damage=talentDamage(hero,low+Math.floor(random()*(high-low+1)),random);
  const hitTargets=[];
  const distance=t=>Math.hypot(t.x-hero.x,t.y-hero.y)-t.radius;
  if(item.attack.single)targets=[...targets].sort((a,b)=>distance(a)-distance(b));
  for(const target of targets){
    if(!target.hp||!isInsideAttackShape(item.attack,item.reach,hero,target,angle))continue;
    weaponHit(hero,target,damage,Math.atan2(target.y-hero.y,target.x-hero.x),targets);
    hitTargets.push(target);
    if(item.attack.single)break;
  }
  applyWeaponEffects(item.attack?.effects,{item,hero,hits:hitTargets,damage,angle});
  return hitTargets.length;
}

// GearCombat is the single small adapter used by the game loop. Stateful
// projectile behavior lives in its own module; melee geometry stays pure above.
export function createGearCombat(hero,random=Math.random){
  const projectile=createProjectileRuntime(hero,random);
  return {
    drawString:projectile.charge,
    update:projectile.update,
    draw(c){projectile.draw(c)},
    get sad(){return projectile.sad},
    cancelCharge(){projectile.cancelCharge()},
    reset(){projectile.reset()}
  };
}
