import test from 'node:test';
import assert from 'node:assert/strict';
import {hudOpacity,hudObscured,hudOffset} from '../src/characterHud.js';

test('HUD fades smoothly toward half opacity and recovers',()=>{
  const fading=hudOpacity(1,true,.1);
  assert.ok(fading>.5&&fading<1);
  assert.ok(hudOpacity(fading,false,.1)>fading);
  assert.ok(Math.abs(hudOpacity(1,true,2)-.5)<.001);
  assert.equal(hudOpacity(1,true,0),1);
});

test('HUD detects living enemies inside its screen region at different zooms',()=>{
  const hero={x:0,y:0,hp:20};
  for(const scale of [.35,.65,1]){
    const enemy={x:0,y:-48-hudOffset(true)/scale,hp:20};
    assert.ok(hudObscured(hero,[hero,enemy],scale,true));
    enemy.hp=0;
    assert.equal(hudObscured(hero,[enemy],scale,true),false);
    enemy.hp=20;enemy.x=1000;
    assert.equal(hudObscured(hero,[enemy],scale,true),false);
  }
  assert.equal(hudObscured(hero,[hero],1,true),false);
});
