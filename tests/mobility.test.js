import test from 'node:test';
import assert from 'node:assert/strict';
import {startDodge,stepDodge,stepLunge,rollTemperament,dodgeRules,dodgeCharge} from '../src/mobility.js';

const hero=()=>({x:200,y:0,hp:100,radius:30});
const soldier=target=>({x:0,y:0,radius:38,assaultTarget:target,
  type:{hp:5,attackInterval:1.2,reach:10,radius:38}});

test('Close enemies approach for an ordinary attack instead of rolling a lunge',()=>{
  const h=hero(),u=soldier(h);
  h.x=112;
  for(let i=0;i<50;i++)stepLunge(u,h,.04,()=>assert.fail('unexpected lunge roll'));
  assert.equal(u.tactic,'fight');
  assert.ok(h.x-u.x<=81&&h.x-u.x>=71);
});

test('Solo lunge rolls once per second and cools down after a hit',()=>{
  const h=hero(),u=soldier(h);
  let rolls=0;
  const roll=()=>{rolls++;return .2};
  u.pack={};stepLunge(u,h,.04,roll);
  assert.equal(rolls,0);
  u.pack=null;
  h.x=121;
  for(let i=0;i<49;i++)assert.ok(stepLunge(u,h,.04,roll));
  assert.equal(rolls,1);
  assert.ok(u.y!==0);
  const gap=()=>Math.hypot(u.x-h.x,u.y-h.y);
  const before=gap();
  assert.ok(stepLunge(u,h,.04,()=>.199));
  assert.ok(gap()>before);
  for(let i=0;i<60&&u.lunge;i++)stepLunge(u,h,.02);
  assert.equal(u.lungeHit,h);
  const after=gap();
  for(let i=0;i<49;i++)stepLunge(u,h,.02,()=>0);
  assert.ok(gap()>after);
  assert.equal(u.lunge,null);
  for(let i=0;i<100&&!u.lunge;i++)stepLunge(u,h,.02,()=>0);
  assert.ok(u.lunge);
});

test('A prolonged duel raises the lunge chance and committing resets it',()=>{
  const h=hero(),u=soldier(h);
  h.x=121;
  let rolls=0;
  for(let i=0;i<110&&!u.lunge;i++)stepLunge(u,h,.02,()=>{rolls++;return .23});
  assert.equal(rolls,2);
  assert.ok(u.lunge);
  assert.equal(u.duel.elapsed,0);
});

test('Dodge moves a fixed distance and avoids the locked attack line',()=>{
  const h=hero(),u=soldier(h);
  h.x=121;
  stepLunge(u,h,.01);
  u.x=u.y=0;u.duel.wait=.01;
  stepLunge(u,h,.01,()=>0);
  assert.equal(startDodge(h,0,0),false);
  assert.ok(startDodge(h,0,1));
  for(let i=0;i<10;i++){stepDodge(h,.03);stepLunge(u,h,.03)}
  assert.ok(u.x<0);
  assert.ok(Math.abs(h.y-dodgeRules.distance)<1e-6);
  assert.equal(startDodge(h,1,0),false);
  for(let i=0;i<60;i++){stepDodge(h,.03);stepLunge(u,h,.03)}
  assert.equal(u.lungeHit,null);
  assert.ok(startDodge(h,1,1));
});

test('Dodge cooldown lasts 1.8 seconds and its ring fills steadily',()=>{
  const h=hero();
  assert.equal(dodgeRules.cooldown,1.8);
  assert.equal(startDodge(h,1,0),true);
  assert.equal(h.dodgeCooldown,1.8);
  assert.equal(dodgeCharge(1.8),0);
  assert.ok(Math.abs(dodgeCharge(.9)-.5)<1e-10);
  assert.equal(dodgeCharge(0),1);
});

test('Temperaments affect chance; the locked endpoint includes the windup step',()=>{
  for(const [seed,chance,distance] of [[0,.15,121],[.5,.2,123],[.99,.25,126]]){
    const h=hero(),u=soldier(h);
    h.x=distance;
    u.temperament=rollTemperament(()=>seed);
    assert.equal(u.temperament.chance,chance);
    stepLunge(u,h,.01);
    u.x=u.y=0;u.duel.wait=0;
    stepLunge(u,h,.02,()=>chance-.001);
    assert.ok(Math.abs(u.x+u.lunge.left-distance)<1e-6);
    h.y=200;
    while(u.lunge)stepLunge(u,h,.02);
    assert.ok(Math.abs(u.x-distance)<1e-6);
  }
});

test('Only roll at combat spacing with an open lane; a late blocker cancels the dash',()=>{
  const h=hero(),u=soldier(h),v={x:70,y:0,hp:5};
  const noRoll=()=>assert.fail('invalid lunge roll');
  stepLunge(u,h,.01);
  u.duel.wait=0;
  stepLunge(u,h,.02,noRoll);
  h.x=121;u.x=u.y=0;
  stepLunge(u,h,.02,noRoll,[u,v]);
  u.x=u.y=0;v.y=100;
  stepLunge(u,h,.02,()=>0,[u,v]);
  assert.ok(u.lunge);
  v.y=0;
  stepLunge(u,h,.02,noRoll,[u,v]);
  assert.equal(u.lunge,null);
  assert.ok(!u.lungeHit);
});
