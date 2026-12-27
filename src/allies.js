import {arena,TAU,wallDistance} from './arena.js';
import {packSprite} from './weapons/pack.js';
import {makeSprite,makeTintedSprite} from './player.js';
import {createShooter} from './shooter.js';
import {createArcherAI} from './archerAI.js';
import {createFear,nearbyLoss} from './fear.js';
import {drawArrow} from './weapons/visuals/arrow.js';

import {units as roles} from './units/catalog.js';
const stats=roles.archer;
const hood=makeSprite([
  '       ###      ',
  '     ##hhg#     ',
  '    #hhggdg#    ',
  '   #hgggdddg#   ',
  '  #hgg#####dg#  ',
  '  #gg#nnnnn#d#  ',
  '  #gd#nttntt##  ',
  '  #dd#nnnnnn#   ',
  '   #dg#####d#   ',
  '  ##dhggggg##   ',
  ' #gd#dddadg#g#  ',
  ' #dd#ggaddd#d#  ',
  ' #dd#dadddg###  ',
  '#ddd#aaaYaa#    ',
  '#dd#dggddgg#    ',
  '#d#ddd####dd#   ',
  '## #aa#  #aa#   ',
  '   ####  ####   '
],{'#':'#090e1c',n:'#101324',h:'#65bb98',g:'#266655',d:'#163333',t:'#85ffda',a:'#a56e42',Y:'#ffda82'});
const flash=makeTintedSprite(hood);
const bow=makeSprite([
  ' ##      ',
  '#g#      ',
  '#yg#     ',
  ' #yg##   ',
  '  ##yg#  ',
  '    #yg# ',
  '     #hg#',
  '     #hg#',
  '    #gt# ',
  '    #ac# ',
  '    #ac# ',
  '    #gt# ',
  '     #hg#',
  '     #hg#',
  '    #yg# ',
  '  ##yg#  ',
  ' #yg##   ',
  '#yg#     ',
  '#g#      ',
  ' ##      '
],{'#':'#090e1c',y:'#ffe292',g:'#ac652d',h:'#ffeec3',t:'#67ffce',a:'#592f2c',c:'#ba7953'});

const sorrow=makeSprite([
  '       ####    ',
  '     ##hhgg#   ',
  '   ##hhggggd#  ',
  '  #hgg#####gd# ',
  ' #hg#vvvvvv#d# ',
  ' #g#vwwwwwwv#d#',
  '#gg#w##ww##w#d#',
  '#g#w#wwwwww#w##',
  '#d#w###ww###w##',
  '#d#vwwwwwwwav##',
  '#d#vww####wav##',
  ' #d#w#vvvv#a#d#',
  ' #dd#vvvvvv#ad#',
  '  #d#######ad# ',
  '   ##ddggdd##  ',
  '     ######    '
],{'#':'#1d1036',h:'#89ebc2',g:'#38977c',d:'#185052',v:'#b9c8ec',w:'#fff3ff',a:'#45cfff'});

export function drawArcherPortrait(c){
  c.drawImage(hood,-35,-42,64,72);
  c.drawImage(bow,14,-39,33,74);
}
export function drawWeapon(c,u,scale,elapsed){
  const p=u.weapon.progress;
  const angle=u.aim??(u.face<0?Math.PI:0);
  const nock=22-20*p;
  // Leave room above the hood for the raised bow and its arrow.
  const lift=p||u.aimRange?Math.max(0,-Math.sin(angle)*90-36):0;
  c.save();
  c.translate(0,-Math.round(lift));
  c.fillStyle='#071623';c.fillRect(-29,-59,58,9);
  c.fillStyle=u.flash?'#ff7663':'#6de4ac';c.fillRect(-27,-57,54*u.hp/u.maxHp,5);
  if(u.weapon.sad){
    const size=Math.max(46,22/scale);
    c.drawImage(sorrow,-size/2,-65-size+Math.sin(elapsed*4+u.angle)*3,size,size);
  }else if(p){
    c.fillStyle='#071623';c.fillRect(-29,-69,58,10);
    c.fillStyle='#493b34';c.fillRect(-27,-67,54,5);
    c.fillStyle='#ffc765';c.fillRect(-27,-67,54*p,5);
    c.fillStyle='#fff7cb';c.fillRect(-28+54*p,-68,3,7);
  }
  c.restore();
  c.save();
  c.scale(u.face,1);c.translate(0,-3*Math.abs(Math.sin(u.walk)));
  c.drawImage(u.flash?flash:hood,-32,-42,64,72);
  c.restore();
  c.translate(0,-8);
  c.rotate(angle);
  const limb=stats.weapon==='longbow'?40:33;
  c.beginPath();c.moveTo(22,-limb);c.lineTo(nock,0);c.lineTo(22,limb);
  c.strokeStyle='#091523';c.lineWidth=5;c.stroke();
  c.strokeStyle='#dcffe5';c.lineWidth=2;c.stroke();
  if(stats.weapon==='longbow')c.drawImage(packSprite('longbow')??bow,16,-44,36,88);
  else c.drawImage(bow,16,-37,33,74);
  if(p){
    drawArrow(c,{x:nock+22,y:8,angle:0});
  }
}

function slot(hero,angle){
  const p={x:hero.x+145*Math.cos(angle),y:hero.y+145*Math.sin(angle),radius:26};
  arena.confine(p);
  // At the wall, slide a blocked slot along the perimeter, clear of the hero.
  if(Math.hypot(p.x-hero.x,p.y-hero.y)<80){
    const a=Math.atan2(hero.y,hero.x)+(hero.x*p.y-hero.y*p.x<0?-.075:.075);
    p.x=(arena.radius-p.radius)*Math.cos(a);
    p.y=(arena.radius-p.radius)*Math.sin(a);
  }
  return p;
}

// Test the full distance covered this frame, including at ×2 speed.
function advance(arrow,dt,enemies){
  arrow.left=Math.min(arrow.left,wallDistance(arrow,arrow.nx,arrow.ny,3));
  const step=Math.min(arrow.left,stats.arrowSpeed*dt);
  let first=null,nearest=Infinity;
  for(const enemy of enemies){
    if(!enemy.hp)continue;
    const dx=enemy.x-arrow.x,dy=enemy.y-arrow.y;
    const along=dx*arrow.nx+dy*arrow.ny,side=dx*arrow.ny-dy*arrow.nx;
    const chord2=(enemy.radius+3)**2-side**2;
    if(chord2<0)continue;
    const half=Math.sqrt(chord2),entry=Math.max(0,along-half);
    if(along+half>=0&&entry<=step&&entry<nearest){first=enemy;nearest=entry}
  }
  if(first){
    first.hit(arrow.damage,arrow.angle,'ranged');
    return false;
  }
  arrow.x+=step*arrow.nx;arrow.y+=step*arrow.ny;
  arrow.left-=step;
  return arrow.left>0;
}

function separateAllies(units,hero,dt){
  for(const u of units){
    if(!u.hp||!u.solid)continue;
    for(const v of [hero,...units]){
      if(v===u||!v.hp||(v!==hero&&!v.solid))continue;
      const dx=u.x-v.x,dy=u.y-v.y,d=Math.hypot(dx,dy);
      const contact=u.radius+v.radius+3;
      const space=v===hero||u.weapon.sad?0:Math.min(38,Math.max(0,93-d)*dt*4);
      const overlap=Math.max(contact-d,space);
      if(overlap<=0)continue;
      u.x+=overlap*(d?dx/d:Math.cos(u.angle));
      u.y+=overlap*(d?dy/d:Math.sin(u.angle));
      arena.confine(u);
      // Slide sideways when the hero pins an archer against the boundary.
      const remaining=u.radius+v.radius+3-Math.hypot(u.x-v.x,u.y-v.y);
      if(remaining>.001){
        const angle=Math.atan2(u.y,u.x)+(v.x*u.y-v.y*u.x<0?-1:1)*remaining/(arena.radius-u.radius);
        u.x=(arena.radius-u.radius)*Math.cos(angle);
        u.y=(arena.radius-u.radius)*Math.sin(angle);
      }
    }
  }
}

export function createAllies(hero,random=Math.random){
  const arrows=[];
  const plan=createArcherAI(stats.reach);
  let called=false,elapsed=0;
  const units=[];
  function reinforce(){
    const count=Math.min(3,hero.archerCount||0);
    while(units.length<count)units.push(makeArcher(units.length));
  }
  function makeArcher(i){
    const angle=[0,-.7,.7][i]-Math.PI/2;
    return {
      ...slot(hero,angle),angle,hp:stats.hp,maxHp:stats.hp,face:i===2?-1:1,
      kind:'archer',solid:true,weapon:createShooter(random,{
        duration:stats.attackInterval,damage:[stats.damage,stats.maxDamage],misfireChance:stats.misfire/100
      }),fearMeter:createFear(stats.fearBase),flash:0,walk:0,
      hurt(amount){
        if(this.hp<=0||amount<=0)return;
        const before=this.hp;
        this.hp=Math.max(0,this.hp-amount);
        this.fearMeter.damage(before,this.hp);
        if(!this.hp)nearbyLoss(this,[hero,...units]);
        this.flash=.2;
      }
    };
  }
  reinforce();
  function callArchers(enabled){called=enabled}
  function update(dt,enemies){
    reinforce();
    elapsed+=dt;
    const active=units.filter(u=>u.hp>0);
    const group=active.length&&plan(dt,active,enemies,hero,called);
    for(const u of active){
      u.fearMeter.tick(dt);
      u.flash=Math.max(0,u.flash-dt);
      if(u.weapon.sad)continue;
      const goal=group.goal(u);
      const dx=goal.x-u.x,dy=goal.y-u.y;
      const distance=Math.hypot(dx,dy),step=Math.min(distance,dt*stats.speed*(goal.speed??230)/230);
      if(distance){
        u.x+=step*dx/distance;u.y+=step*dy/distance;
        u.walk+=step*.075;
        arena.confine(u);
      }
    }
    separateAllies(units,hero,dt);
    for(const u of active){
      if(u.weapon.sad){u.weapon.update(dt);continue}
      if(u.fearMeter.scared)continue;
      let target=group.focus,range=stats.reach;
      if(target&&Math.hypot(target.x-u.x,target.y-u.y)>range)target=null;
      if(!target)for(const enemy of enemies){
        if(!enemy.hp)continue;
        const d=Math.hypot(enemy.x-u.x,enemy.y-u.y);
        if(d<=range){target=enemy;range=d}
      }
      u.aimRange=target?Math.hypot(target.x-u.x,target.y-u.y):0;
      if(target){
        if(Math.abs(target.x-u.x)>5)u.face=target.x<u.x?-1:1;
        u.aim=Math.atan2(target.y-u.y,target.x-u.x);
      }
      const shot=u.weapon.update(dt,target?u.aim:null);
      if(u.weapon.sad)u.aim=null;
      if(shot)arrows.push({...shot,x:u.x,y:u.y,nx:Math.cos(shot.angle),ny:Math.sin(shot.angle),left:stats.reach});
    }
    for(let i=arrows.length-1;i>=0;i--){
      if(!advance(arrows[i],dt,enemies))arrows.splice(i,1);
    }
  }
  function draw(c,scale=1){
    c.save();
    c.imageSmoothingEnabled=false;
    for(const u of units){
      if(!u.hp)continue;
      c.save();c.translate(u.x,u.y);
      c.beginPath();c.ellipse(0,29,34,11,0,0,TAU);
      c.fillStyle='#061b20aa';c.fill();
      c.strokeStyle='#61d9ab';c.lineWidth=3;c.stroke();
      drawWeapon(c,u,scale,elapsed);
      c.restore();
    }
    for(const a of arrows)drawArrow(c,a);
    c.restore();
  }
  return {units,update,draw,callArchers};
}
