import test from 'node:test';
import assert from 'node:assert/strict';
import {syncArrows,arrowTip} from '../src/arrowMotion.js';

test('Arrow moves between packets and stays continuous on a late update',()=>{
  const visible=new Map();
  const arrow={id:1,x:0,y:4,speed:900,left:920,angle:0};
  syncArrows(visible,[arrow],0);
  assert.equal(arrowTip(visible.get(1),15).x,13.5);
  const before=arrowTip(visible.get(1),45);
  syncArrows(visible,[{...arrow,x:30,left:890}],45);
  assert.deepEqual(arrowTip(visible.get(1),45),before);
  assert.ok(arrowTip(visible.get(1),55).x>before.x);
  syncArrows(visible,[],60);
  assert.equal(visible.size,0);
});

test('Simultaneous arrows stay independent and stop at maximum range',()=>{
  const visible=new Map();
  const arrow={id:1,x:0,y:0,speed:900,left:10,angle:0};
  syncArrows(visible,[arrow,{...arrow,id:2,angle:Math.PI}],0);
  assert.equal(arrowTip(visible.get(1),50).x,10);
  assert.equal(arrowTip(visible.get(2),50).x,-10);
});
