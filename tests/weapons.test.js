import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponStats,weapons} from '../src/weapons/catalog.js';
import {isInsideAttackShape} from '../src/weapons/targeting.js';
import {createGearCombat,impact} from '../src/gearCombat.js';
import {sketch} from '../src/itemArt.js';
import {heroIds,practiceItem} from '../src/armory.js';
import {centeredSpriteRect} from '../src/weapons/pack.js';
import {thrustExtension} from '../src/weapons/visuals/thrust.js';

const hero=()=>({x:0,y:0,hp:50,showHealth(){}});
const target=(x,y=0)=>({x,y,hp:100,radius:0,hit(n){this.hp-=n}});

test('Shop weapons have usable stats and icons',()=>{
  for(const id of weapons){
    const item=weaponStats(id);
    assert.ok(item.duration>0&&item.reach>0&&item.damage[0]<=item.damage[1],id);
    assert.match(sketch(id),/<(?:path|image)\b/);
    assert.ok(['melee','projectile'].includes(item.attack.mode),id);
  }
});

test('Weapon pack icons cover merchant and unit equipment',()=>{
  for(const id of ['stick','sharpSpear','stake','spear','unit-spear','shortBow','bow','unit-longbow']){
    assert.match(sketch(id),/<image href="[^"]+-icon\.png"/);
  }
});
test('The merchant stick is also available in training weapon selection',()=>{
  assert.ok(heroIds.includes('stick'));
  const item=practiceItem('stick');
  assert.equal(item.name,'Палка');
  assert.equal(item.attack.visual,'stick');
});
test('Packed stick and spear image bounds are centered on the character origin',()=>{
  for(const [width,length] of [[10,99],[21,240],[15,194]]){
    const rect=centeredSpriteRect(width,length);
    assert.equal(rect.x+rect.width/2,0);
    assert.equal(rect.y+rect.height/2,0);
  }
});
test('Spear and stick extend forward during the thrust and return after impact',()=>{
  assert.equal(thrustExtension(null),0);
  assert.equal(thrustExtension(.08),0);
  assert.equal(thrustExtension(.4),1);
  assert.ok(thrustExtension(.24)>0&&thrustExtension(.24)<1);
  assert.ok(thrustExtension(.75)<1&&thrustExtension(.75)>0);
  assert.equal(thrustExtension(1),0);
});

test('Attack geometry follows rotation, width, angle and reach',()=>{
  const inside=(shape,x,y)=>isInsideAttackShape(shape,100,hero(),target(x,y),Math.PI/2);
  const line={shape:'line',width:6},cone={shape:'cone',halfAngle:Math.PI/6};
  assert.ok(inside(line,5,90));
  assert.ok(!inside(line,7,90));
  assert.ok(!inside(line,0,-10));
  assert.ok(inside(cone,20,60));
  assert.ok(!inside(cone,40,60));
  assert.ok(inside({shape:'circle'},-100,0));
  assert.ok(!inside({shape:'circle'},-101,0));
});

test('A new melee ID can combine a line and capped healing',()=>{
  const user=hero(),item={...weaponStats('spear'),id:'thorn'};
  item.attack={...item.attack,effects:[{type:'heal',perTarget:2,maxTotal:3}]};
  assert.equal(impact(item,user,0,[target(30),target(60),target(-50)]),2);
  assert.equal(user.hp,53);
});

test('Custom projectile uses its own timing, damage, range and healing across frames',()=>{
  const user=hero(),gear=createGearCombat(user,()=>0);
  const item={id:'bolt',duration:.4,damage:[9,9],reach:100,attack:{
    mode:'projectile',projectile:{speed:100,pierce:4,hitRadius:0},
    effects:[{type:'heal',perTarget:2,maxTotal:3}]
  }};
  const targets=[target(25),target(75),target(101)];
  assert.equal(gear.drawString(.2,item,0),false);
  assert.equal(gear.drawString(.2,item,0),true);
  gear.update(.5,targets);
  assert.equal(user.hp,52);
  gear.update(1,targets);
  assert.equal(user.hp,53);
  assert.deepEqual(targets.map(t=>t.hp),[91,91,100]);
  assert.ok(gear.drawString(2,weaponStats('bow',3),0));
  assert.ok(gear.sad);
  gear.update(2,[]);
  assert.equal(gear.sad,false);
});

test('Dodge cancellation clears a held draw but preserves an arrow already released',()=>{
  const user=hero(),gear=createGearCombat(user,()=>.5);
  const victim=target(45);
  const item={id:'testBow',duration:.4,damage:[3,3],reach:500,attack:{
    mode:'projectile',visual:'bow',projectile:{speed:100,pierce:1}
  }};
  assert.equal(gear.drawString(.4,item,0),true);
  gear.cancelCharge();
  gear.update(.1,[victim]);
  assert.equal(victim.hp,100);
  gear.update(.4,[victim]);
  assert.equal(victim.hp,97);
  gear.drawString(.1,item,0,true);
  gear.cancelCharge();
  assert.equal(gear.sad,false);
});

test('Bow upgrades apply once per shot',()=>{
  const gear=createGearCombat(hero(),()=>.5),enemy=target(100);
  gear.drawString(2,weaponStats('bow',3),0);
  gear.update(.2,[enemy]);
  assert.equal(enemy.hp,93);
});
