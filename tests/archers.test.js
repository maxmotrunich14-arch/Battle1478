import test from 'node:test';
import assert from 'node:assert/strict';
import {createShooter} from '../src/shooter.js';
import {createArcherAI} from '../src/archerAI.js';
import {chargeSpreadScale} from '../src/weapons/projectileRuntime.js';

test('Archers follow a distant hero only while called',()=>{
  const plan=createArcherAI();
  const hero={x:800,y:0,radius:30};
  const units=[-60,0,60].map(y=>({x:0,y,radius:26}));
  for(const called of [false,true,false]){
    const group=plan(.05,units,[],hero,called);
    for(const u of units){
      const goal=group.goal(u);
      if(called)assert.ok(goal.x>u.x);
      else assert.equal(goal,u);
    }
  }
});

test('One roll per draw, four damage values and two seconds between shots',()=>{
  const rolls=[.01,0,.2,.25,.4,.5,.8,.999];
  const weapon=createShooter(()=>rolls.shift());
  const shots=[];
  for(let i=1;i<=480;i++){
    const shot=weapon.update(1/60,0);
    if(shot)shots.push([i,shot.damage]);
  }
  assert.deepEqual(shots,[[120,3],[240,4],[360,5],[480,6]]);
  assert.equal(rolls.length,0);
});

test('A slipped arrow deals one damage, then two seconds of waiting and a new draw',()=>{
  const rolls=[.0099,.5,0,.5,.9];
  const weapon=createShooter(()=>rolls.shift());
  const shots=[];
  for(let i=1;i<=104;i++){
    const shot=weapon.update(.05,1);
    if(shot)shots.push([i,shot.damage,shot.angle]);
    assert.equal(weapon.sad,i>=24&&i<64);
  }
  assert.deepEqual(shots,[[24,1,1-Math.PI/9],[104,6,1]]);
});

test('A held bow keeps charging and fires in the final aimed direction on release',()=>{
  const rolls=[.5,.5];
  const weapon=createShooter(()=>rolls.shift(),{duration:1,damage:[3,6],misfireChance:0});
  assert.equal(weapon.update(.5,0,true),undefined);
  assert.equal(weapon.update(.01,Math.PI/4,false).angle,Math.PI/4);
  assert.equal(rolls.length,0);
});

test('Full draw raises bow damage and narrows the configured spread',()=>{
  const shoot=charge=>{
    const weapon=createShooter(()=>.5,{duration:1,damage:[3,6],misfireChance:0});
    weapon.update(charge,0,true);
    return weapon.update(.001,Math.PI/4,false);
  };
  assert.equal(shoot(.5).damage,2.5);
  assert.equal(shoot(.75).damage,3.75);
  assert.equal(shoot(1).damage,5);
  assert.ok(Math.abs(chargeSpreadScale(.18,.2)-.856)<1e-9);
  assert.ok(Math.abs(chargeSpreadScale(1,.2)-.2)<1e-9);
});

test('Choose an opening in any direction; focus a blocker in a closed ring',()=>{
  const hero={x:0,y:0,radius:30};
  const units=[{x:0,y:-195},{x:-40,y:-135},{x:40,y:-135}].map(u=>({...u,radius:26}));
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const ring=Array.from({length:12},(_,j)=>({
      x:180*Math.cos(angle+j*Math.PI/6),y:-155+180*Math.sin(angle+j*Math.PI/6),radius:24,hp:5
    }));
    const group=createArcherAI()(.05,units,ring.slice(2,-1),hero);
    const center={x:0,y:-155,radius:26};
    const goal=group.goal(center);
    assert.ok(goal.x*Math.cos(angle)+(goal.y+155)*Math.sin(angle)>50);
    const closed=createArcherAI()(.05,units,ring,hero);
    assert.ok(ring.includes(closed.focus));
  }
});
