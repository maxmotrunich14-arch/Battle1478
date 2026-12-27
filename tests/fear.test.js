import test from 'node:test';
import assert from 'node:assert/strict';
import {createFear,nearbyLoss} from '../src/fear.js';

test('Skeleton thresholds are personal and trigger at equality',()=>{
  const meters=[0,.2,.4,.6,.999].map(n=>createFear(10,()=>n));
  assert.deepEqual(meters.map(m=>m.threshold),[8,9,10,11,12]);
  for(const m of meters){
    m.add(m.threshold-1);
    assert.equal(m.scared,false);
    m.add(1);
    assert.equal(m.scared,true);
  }
});

test('First wound and reaching one HP stack without repeated bonuses',()=>{
  const m=createFear();
  m.damage(5,1);assert.equal(m.value,5);
  m.damage(1,1);m.damage(5,3);m.damage(3,2);
  assert.equal(m.value,5);
  m.damage(2,1);assert.equal(m.value,9);
});

test('Fear decays in five-second steps, independent of frame rate',()=>{
  for(const dt of [.05,.1,1/60]){
    const m=createFear(10,()=>.5);
    m.add(10);
    for(let i=0;i<Math.round(5/dt)-1;i++)m.tick(dt);
    assert.equal(m.scared,true);
    m.tick(dt);assert.equal(m.value,9);
    assert.equal(m.scared,false);
    m.tick(10);assert.equal(m.value,7);
    m.tick(80);assert.equal(m.value,0);
    m.add(2);m.tick(4.99);assert.equal(m.value,2);
  }
});

test('Only nearby living teammates react to a death',()=>{
  const group=[0,100,500].map(x=>({x,y:0,hp:x?5:0,fearMeter:createFear()}));
  nearbyLoss(group[0],group);
  assert.deepEqual(group.map(u=>u.fearMeter.value),[0,2,0]);
});
