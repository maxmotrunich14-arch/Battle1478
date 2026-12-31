import test from 'node:test';
import assert from 'node:assert/strict';
import {pushSample,sampleMotion,smoothAngle,remoteDelay} from '../src/remoteMotion.js';

test('Remote motion interpolates between snapshots and extrapolates short gaps',()=>{
  const history=[];
  pushSample(history,0,0,10);
  pushSample(history,33,31,10);
  pushSample(history,66,62,10);
  assert.equal(sampleMotion(history,0).x,0);
  assert.equal(sampleMotion(history,49.5).x,46.5);
  assert.ok(remoteDelay>=66&&remoteDelay<100);
  const short=sampleMotion(history,80);
  assert.equal(short.x,62+14*31/33);
  const capped=sampleMotion(history,200);
  assert.equal(capped.x,62+60*31/33);
});

test('Remote motion snaps after teleports and long gaps',()=>{
  const history=[];
  pushSample(history,0,0,0);
  pushSample(history,33,1000,0);
  assert.equal(history.length,1);
  assert.equal(sampleMotion(history,33).x,1000);
  pushSample(history,600,1000,100);
  assert.equal(history.length,1);
  assert.deepEqual(sampleMotion(history,600),{x:1000,y:100,dodge:null});
});

test('Remote dodge state follows the interpolated movement segment',()=>{
  const history=[];
  pushSample(history,0,0,0,null);
  pushSample(history,33,26,0,{x:1,y:0,left:.12});
  pushSample(history,66,52,0,null);
  assert.equal(sampleMotion(history,16).dodge.x,1);
  assert.equal(sampleMotion(history,49).dodge.x,1);
  assert.equal(sampleMotion(history,66).dodge,null);
});

test('Remote bow angle eases over the shortest arc',()=>{
  const partial=smoothAngle(0,Math.PI/2,.05,22);
  assert.ok(partial>0&&partial<Math.PI/2);
  const wrapped=smoothAngle(3.1,-3.1,.1,10);
  assert.ok(wrapped>3.1&&wrapped<3.2);
  assert.equal(smoothAngle(NaN,1.2,.05),1.2);
  assert.equal(smoothAngle(.4,NaN,.05),.4);
});

test('A missing packet cannot leave the remote dodge trail stuck on',()=>{
  const history=[];
  pushSample(history,0,0,0,{x:1,y:0,left:.1});
  assert.equal(sampleMotion(history,150).dodge,null);
  pushSample(history,33,26,0,{x:1,y:0,left:.067});
  assert.equal(sampleMotion(history,150).dodge,null);
});
