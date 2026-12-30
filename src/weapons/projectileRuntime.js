import {createShooter} from '../shooter.js';
import {wallDistance} from '../arena.js';
import {talentDamage} from '../progression/model.js';
import {weaponHit} from '../progression/specialties.js';
import {drawProjectile} from './visuals.js';
import {applyWeaponEffects} from './effects.js';

export function chargeSpreadScale(charge,fullChargeSpread=1){
  const power=Math.max(0,Math.min(1,charge));
  const full=Math.max(0,Math.min(1,fullChargeSpread));
  return 1-power*(1-full);
}

// Shared runtime for drawn/released projectiles (arrows, bolts, fireballs, etc.).
export function createProjectileRuntime(hero,random=Math.random){
  let shooter=null,projectiles=[];

  function charge(dt,item,angle,held){
    if(shooter?.sad)return false;
    const config=item.attack.projectile;
    shooter??=createShooter(random,{
      duration:item.duration,damage:item.damage,misfireChance:config.misfireChance??0
    });
    const shot=shooter.update(dt,angle,held);
    if(!shot)return false;
    const misfire=shooter.sad;
    if(config.spread&&!misfire){
      const charge=shot.charge??0;
      const spreadScale=chargeSpreadScale(charge,config.fullChargeSpread??1);
      shot.angle+=(random()*2-1)*config.spread*spreadScale*(1-Math.min(100,hero.traits?.accuracy||0)/100);
    }
    if(!misfire)shooter=null;
    projectiles.push({
      ...shot,item,x:hero.x,y:hero.y,left:item.reach,hit:new Set(),
      damage:misfire?(config.misfireDamage??1):talentDamage(hero,shot.damage,random),
      pierce:Math.max(1,misfire?(config.misfirePierce??1):(config.pierce??1)+(hero.pierce||0)),
      speed:projectileSpeed(config.speed??700,shot.charge??1),hitRadius:config.hitRadius??3,
      visual:config.visual??'arrow',color:item.color
    });
    return true;
  }

  function update(dt,targets){
    if(shooter?.sad){
      shooter.update(dt);
      if(!shooter.sad)shooter=null;
    }
    for(const projectile of projectiles){
      const nx=Math.cos(projectile.angle),ny=Math.sin(projectile.angle),contacts=[];
      if(projectile.visual==='arrow'||projectile.visual==='bolt'){
        projectile.left=Math.min(projectile.left,wallDistance(projectile,nx,ny,projectile.hitRadius));
      }
      const step=Math.min(projectile.left,dt*projectile.speed);
      for(const target of targets){
        if(!target.hp||projectile.hit.has(target))continue;
        const dx=target.x-projectile.x,dy=target.y-projectile.y;
        const along=dx*nx+dy*ny,across=dx*ny-dy*nx;
        const radius=(target.radius||0)+projectile.hitRadius;
        const half=Math.sqrt(Math.max(0,radius*radius-across*across));
        if(Math.abs(across)<=radius&&along+half>=0&&along-half<=step){
          contacts.push({target,entry:along-half});
        }
      }
      const hits=[],previousHits=projectile.hit.size;
      for(const {target} of contacts.sort((a,b)=>a.entry-b.entry)){
        weaponHit(hero,target,projectile.damage,projectile.angle,targets,projectile.item.attack.visual);
        hits.push(target);
        projectile.hit.add(target);
        projectile.pierce--;
        if(projectile.pierce<=0)break;
      }
      if(hits.length){
        const {item,damage,angle}=projectile;
        applyWeaponEffects(item.attack.effects,{item,hero,hits,previousHits,damage,angle});
      }
      projectile.x+=step*nx;projectile.y+=step*ny;projectile.left-=step;
    }
    projectiles=projectiles.filter(p=>p.left>0&&p.pierce>0);
  }

  return {
    charge,update,
    // Network arenas take ownership of flight and rectangular player collisions.
    takeProjectile(){return projectiles.shift()},
    draw(c){for(const projectile of projectiles)drawProjectile(c,projectile)},
    get sad(){return shooter?.sad??false},
    cancelCharge(){shooter=null},
    reset(){shooter=null;projectiles=[]}
  };
}
export const projectileSpeed=(base,charge)=>base*(.72+.28*charge);
