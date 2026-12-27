import test from 'node:test';
import assert from 'node:assert/strict';
import {profiles,units,configureUnits} from '../src/units/catalog.js';
import {rectangleOverlap,skeletonHitbox,insideTowerFront} from '../src/units/hitbox.js';

test('Gate tower constraints only apply on the actual approach',()=>{
  assert.ok(insideTowerFront(100,220,18));
  assert.ok(!insideTowerFront(0,-2600,18));
  assert.ok(!insideTowerFront(230,120,18));
  assert.ok(!insideTowerFront(0,285,18));
});

test('Body hitboxes cover tall bodies with a rectangular footprint',()=>{
  assert.ok(skeletonHitbox.halfHeight>skeletonHitbox.halfWidth);
  assert.equal(rectangleOverlap({x:0,y:0},{x:45,y:0}).axis,'x');
  assert.equal(rectangleOverlap({x:0,y:0},{x:0,y:65}).axis,'y');
  assert.equal(rectangleOverlap({x:0,y:0},{x:70,y:0}),null);
  assert.equal(rectangleOverlap({x:0,y:0},{x:0,y:90}),null);
});

test('Editor validates saved archer weapon and damage ranges',()=>{
  const data=profiles({archer:{weapon:'sword',hp:-1,speed:Infinity,damage:8,maxDamage:4},infantry:{weapon:'bow'}});
  assert.deepEqual(data.archer,profiles().archer);
  assert.equal(data.infantry,undefined);
  const merged=profiles({archer:{damage:8,maxDamage:4}});
  assert.equal(merged.archer.maxDamage,8);
  assert.deepEqual(profiles(profiles()),profiles());
});

test('Edited archer keeps its identity and independent weapon',()=>{
  const initial=units.archer;
  const config=profiles({archer:{weapon:'longbow',damage:12,speed:159}});
  try{
    configureUnits(config);
    assert.equal(units.archer,initial);
    assert.equal(initial.reach,850);
    assert.equal(initial.damage,12);
    assert.equal(initial.maxDamage,12);
    assert.equal(initial.speed,159);
    assert.equal(initial.weapon,'longbow');
  }finally{configureUnits(profiles())}
});

test('Archer falls back to the default bow when a saved weapon is incompatible',()=>{
  const migrated=profiles({archer:{weapon:'blade',damage:7}});
  assert.equal(migrated.archer.weapon,'bow');
  assert.equal(migrated.archer.damage,3);
  assert.equal(migrated.archer.maxDamage,6);
});
