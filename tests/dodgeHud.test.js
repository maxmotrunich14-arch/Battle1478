import test from 'node:test';
import assert from 'node:assert/strict';
import {getDodge,dodgeTypes,startDodge} from '../src/mobility.js';
import {drawDodgeHud,dodgeHudLayout} from '../src/dodgeHud.js';

function stubCanvas(){
  const calls=[];
  const c={calls};
  for(const method of ['save','restore','translate','rotate','beginPath','arc','fill','stroke','clip',
    'fillRect','strokeRect','moveTo','lineTo','fillText','strokeText']){
    c[method]=(...args)=>{calls.push([method,...args]);return c};
  }
  c.createLinearGradient=()=>{
    const gradient={stops:[],addColorStop(offset,color){gradient.stops.push([offset,color])}};
    return gradient;
  };
  return c;
}

test('Dodge HUD keeps the dodge medallion first and separated from future ability slots',()=>{
  const {dodgeX,dodgeRadius,dividerX,abilityX,abilityRadius}=dodgeHudLayout;
  assert.ok(dodgeX<abilityX[0]);
  assert.ok(dodgeX<dodgeX+dodgeRadius);
  assert.ok(dodgeX+dodgeRadius<dividerX-4);
  assert.ok(dividerX+4<abilityX[0]-abilityRadius);
  assert.equal(abilityX.length,3);
  for(let i=1;i<abilityX.length;i++)assert.ok(abilityX[i]-abilityX[i-1]>abilityRadius*2);
});

test('Equipped dodge supplies the icon type and unknown ids fall back to dash',()=>{
  assert.equal(getDodge('dash'),dodgeTypes.dash);
  assert.equal(getDodge('missing').id,'dash');
  assert.ok(dodgeTypes.dash.icon);
  const p={x:0,y:0,hp:20,dodgeCooldown:0,dodgeId:'dash'};
  assert.ok(startDodge(p,1,0));
  assert.equal(p.dodge.id,'dash');
});

test('Dodge medallion shows a numeric cooldown, refills, and stays quiet when ready',()=>{
  const cooling=stubCanvas();
  drawDodgeHud(cooling,{cooldown:1.24,type:'dash',now:500});
  assert.ok(cooling.calls.some(call=>call[0]==='fillText'&&call[1]==='1,2'));
  assert.ok(cooling.calls.some(call=>call[0]==='arc'));

  const ready=stubCanvas();
  drawDodgeHud(ready,{cooldown:0,type:'dash',now:500});
  assert.ok(!ready.calls.some(call=>call[0]==='fillText'));

  const copy=stubCanvas();
  drawDodgeHud(copy,{cooldown:1,showDodge:false,now:500});
  assert.ok(!copy.calls.some(call=>call[0]==='rotate'));
  assert.equal(copy.calls.filter(call=>call[0]==='fill').length,3);
});
