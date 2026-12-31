import test from 'node:test';
import assert from 'node:assert/strict';
import {resetResources,spendMana,resourcesEnabled,regenerateResources} from '../src/resources.js';

test('Training starts with 100 resources and spends 20 mana per valid button',()=>{
  const p={hp:20};
  resetResources(p);
  assert.deepEqual([p.mana,p.energy],[100,100]);
  for(const key of ['C','V','R','C','V'])assert.ok(spendMana(p,key));
  assert.equal(p.mana,0);
  assert.equal(spendMana(p,'R'),false);
  resetResources(p);
  assert.equal(spendMana(p,'other'),false);
  p.hp=0;
  assert.equal(spendMana(p,'C'),false);
  assert.equal(p.mana,100);
  assert.ok(resourcesEnabled({dev:true}));
  assert.equal(resourcesEnabled({}),false);
});

test('Resources regenerate one every tenth of a second, cap at 100 and stop on death',()=>{
  const p={hp:20};
  resetResources(p);
  p.mana=40;p.energy=0;
  for(let i=0;i<2;i++)regenerateResources(p,1/30);
  assert.deepEqual([p.mana,p.energy],[40,0]);
  regenerateResources(p,1/30);
  assert.deepEqual([p.mana,p.energy],[41,1]);
  regenerateResources(p,.9);
  assert.deepEqual([p.mana,p.energy],[50,10]);
  regenerateResources(p,9);
  assert.deepEqual([p.mana,p.energy],[100,100]);
  p.hp=0;p.mana=10;
  regenerateResources(p,1);
  assert.equal(p.mana,10);
});
