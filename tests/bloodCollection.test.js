import test from 'node:test';
import assert from 'node:assert/strict';
import {createImpacts} from '../src/impacts.js';

test('Collection fades only existing stains; later hits stay visible and collectible',()=>{
  const previous=globalThis.document;
  const paint={clearRect(){},fillRect(){}};
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  try{
    const effects=createImpacts();
    const hit={seed:1,damage:3,angle:0,x:0,y:0,footX:0,footY:28};
    effects.add(hit,0);
    assert.equal(effects.collect(500).length,1);
    assert.equal(effects.collect(600).length,0);
    effects.add({...hit,seed:2},2500);
    const opacity=[];
    const c={save(){},restore(){},drawImage(){opacity.push(this.globalAlpha)}};
    effects.ground(c,3000);
    assert.deepEqual(opacity,[0,1]);
    assert.equal(effects.collect(3100).length,1);
    assert.equal(effects.collect(3200).length,0);
  }finally{
    if(previous===undefined)delete globalThis.document;
    else globalThis.document=previous;
  }
});
