import test from 'node:test';
import assert from 'node:assert/strict';
import {drawTrainingResources} from '../src/hitReaction.js';

test('Training resource HUD draws two full Dota-style bars without touching game state',()=>{
  const calls=[];
  const c={
    save(){},restore(){},beginPath(){},rect(){},clip(){},moveTo(){},lineTo(){},stroke(){},
    fillRect(...args){calls.push(['fillRect',...args,this.fillStyle])},
    fillText(...args){calls.push(['fillText',...args,this.fillStyle])},
    strokeText(...args){calls.push(['strokeText',...args])}
  };
  drawTrainingResources(c);
  assert.equal(calls.filter(x=>x[0]==='fillText').length,0);
  assert.deepEqual(calls.filter(x=>x[0]==='fillRect'&&x[3]===52&&x[4]===4).map(x=>x[5]),[
    '#08a8d2','#20b44a'
  ]);
  assert.deepEqual(calls.filter(x=>x[0]==='fillRect'&&x[3]===54).map(x=>x.slice(1,5)),[
    [-27,12,54,6],[-27,17,54,6]
  ]);
  assert.ok(!('mana' in c)&&!('energy' in c));
});
