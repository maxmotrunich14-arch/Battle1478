import test from 'node:test';
import assert from 'node:assert/strict';
import {followCamera,boundCamera} from '../src/followCamera.js';

test('Camera starts at target and follows without overshooting',()=>{
  const camera={x:0,y:0};
  followCamera(camera,{x:100,y:50},.016);
  assert.equal(camera.x,100);
  followCamera(camera,{x:200,y:50},.016);
  assert.ok(camera.x>100&&camera.x<200);
  assert.equal(camera.y,50);
});
test('Camera bounds include the entire viewport on all four sides',()=>{
  for(const x of [-1200,1200])for(const y of [-1200,1200]){
    const p=boundCamera({x,y},1000,800,.5,1200);
    assert.ok(p.x-1000>=-1200&&p.x+1000<=1200);
    assert.ok(p.y-800>=-1200&&p.y+800<=1200);
  }
});
test('Oversized viewport centers its axis and resize clamps immediately',()=>{
  assert.deepEqual(boundCamera({x:-700,y:700},3000,3000,1,1200),{x:0,y:0});
  assert.deepEqual(boundCamera({x:-700,y:700},2000,2000,1,1200),{x:-200,y:200});
});
test('Larger separation accelerates catch-up; respawn snaps immediately',()=>{
  const near={x:0,y:0,ready:true},far={...near};
  followCamera(near,{x:50,y:0},.016);
  followCamera(far,{x:300,y:0},.016);
  assert.ok(far.x/300>near.x/50);
  followCamera(far,{x:-500,y:40},.016,true);
  assert.equal(far.x,-500);
  assert.equal(far.y,40);
});
