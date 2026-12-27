import test from 'node:test';
import assert from 'node:assert/strict';
import {keys,heroIds,unitIds,practiceItem,settingsFor,saveWeapon,defaultsFor} from '../src/armory.js';
import {items,weaponStats} from '../src/weapons/catalog.js';
import {weapons,profiles,loadProfiles,saveProfiles,configureUnits,units} from '../src/units/catalog.js';
import {impact} from '../src/gearCombat.js';

test('Training catalog covers hero and archer arsenals and respects ranks',()=>{
  assert.deepEqual(heroIds,Object.keys(items));
  assert.deepEqual(unitIds,['unit-bow','unit-longbow']);
  assert.deepEqual(unitIds,Object.keys(weapons).map(id=>'unit-'+id));
  for(const id of keys){
    const item=practiceItem(id,3,{});
    assert.ok(item.tags.length>0);
    assert.ok(item.duration>0&&item.damage[0]>0&&item.damage[1]>=item.damage[0]);
    if(items[id])assert.deepEqual(item.damage,weaponStats(id,items[id].price?3:1).damage);
    else assert.equal(item.rank,1);
  }
});
test('Tag combinations survive upgrades without changing combat rules',()=>{
  const balance={bow:{tags:['fire','ranged','fire','invalid']},'unit-longbow':{tags:['magic','ranged']}};
  const bow=practiceItem('bow',3,balance);
  assert.deepEqual(bow.tags,['ranged','fire']);
  assert.deepEqual(bow.attack,weaponStats('bow',3).attack);
  assert.deepEqual(bow.damage,weaponStats('bow',3).damage);
  assert.deepEqual(practiceItem('unit-longbow',1,balance).tags,['ranged','magic']);
  assert.deepEqual(settingsFor('bow',{bow:{tags:[]}}).tags,[]);
});
test('Single-target line attacks hit only the nearest target, including the dummy at rest',()=>{
  const item={...weaponStats('stick'),id:'single',damage:[2,2],attack:{mode:'melee',shape:'line',width:16,single:true}};
  const hits=[];
  const dummy={x:114,y:0,radius:70,hp:Infinity,hit:n=>hits.push(n)};
  const far={...dummy,x:119,hit:()=>assert.fail('hit a second target')};
  impact(item,{x:0,y:0},0,[far,dummy]);
  assert.deepEqual(hits,[item.damage[0]]);
});
test('Balance edits survive profile saves and preserve unrelated weapons',()=>{
  let raw=null;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>raw,setItem:(_,value)=>{raw=value}
  }});
  try{
    saveWeapon('unit-bow',{...defaultsFor('unit-bow'),low:17});
    saveWeapon('bow',{...defaultsFor('bow'),pierce:7});
    const data=loadProfiles();
    assert.equal(data.archer.damage,17);
    data.archer.damage=9;saveProfiles(data);
    assert.equal(practiceItem('bow').attack.projectile.pierce,7);
    assert.equal(practiceItem('unit-bow').attack.projectile.pierce,1);
    assert.equal(loadProfiles().archer.damage,9);
    saveWeapon('unit-bow',{tags:['ranged','magic']});
    configureUnits();
    assert.deepEqual(units.archer.weaponTags,['ranged','magic']);
    assert.equal(units.archer.damage,9);
    assert.equal(settingsFor('unit-bow').low,17);
    const longbow=loadProfiles();longbow.archer.weapon='longbow';saveProfiles(longbow);
    saveWeapon('unit-longbow',{...defaultsFor('unit-longbow'),low:12});
    assert.equal(loadProfiles().archer.damage,12);
    assert.equal(settingsFor('bow',{bow:{duration:-1}}).duration,2);
  }finally{
    configureUnits(profiles());
    delete globalThis.localStorage;
  }
});
