import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProgress,loadBook,prerequisite,talentDamage} from '../src/progression/model.js';
import {paths} from '../src/progression/schools.js';
import {skills,updateSkills} from '../src/progression/skills.js';
import {startDodge} from '../src/mobility.js';
import {weaponHit} from '../src/progression/specialties.js';

const book=loadBook(JSON.parse(readFileSync(new URL('../src/progression/tree.json',import.meta.url))));
const hero=()=>({hp:100,x:0,y:0,showHealth(){}});
const foe=(x,y=0)=>({x,y,hp:50,maxHp:100,hit(n){this.hp-=n}});

test('Each new tree has a gate, distinct names and reachable talents in a paid run',()=>{
  const p=hero(),run=createProgress(book,p);
  let count=0;
  for(const [key,path] of paths){
    if(path.parent&&!['forest','hellfire','necromancer','militia'].includes(key)){
      assert.equal(run.populated(key),false);
      assert.equal(prerequisite(book[path.parent],key),undefined);
      assert.equal(run.visit(key),false);
      assert.deepEqual(book[key].links,[]);
      continue;
    }
    if(key!=='general')assert.ok(prerequisite(book[path.parent??'general'],key));
    assert.ok(run.visit(key),key);
    const nodes=run.tree.nodes;
    assert.equal(new Set(nodes.map(n=>n.name)).size,nodes.length);
    assert.equal(nodes.length-1,key==='general'?20:path.parent?(key==='forest'?13:10):12);
    if(path.parent)assert.equal(nodes.filter(n=>skills[n.effect]).length,1);
    for(const n of nodes.slice(1)){
      assert.ok(run.available(n.id),`${key}: ${n.name}`);
      while(run.points<n.cost)run.kill();
      assert.ok(run.learn(n.id));
      count++;
    }
  }
  assert.equal(count,111);
  assert.equal(p.skills.size,4);
  createProgress(book,p);
  assert.equal(p.skills.size,0);
  assert.deepEqual(p.traits,{});
  assert.equal(p.spirits.length+p.guards.length+p.burning.size,0);
  assert.equal(p.crit+p.dodgeBonus+p.pierce+p.fury,0);
});

test('Dark Archer recruit talents add one ally each, up to three',()=>{
  const p=hero(),run=createProgress(book,p,true);
  assert.equal(run.visit('general'),true);
  assert.equal(run.learn('skill6'),true);
  assert.equal(run.learn('skill7'),true);
  assert.equal(run.visit('archer'),true);
  assert.equal(run.learn('skill1'),true);
  assert.equal(run.learn('skill2'),true);
  assert.equal(run.visit('forest'),true);
  assert.equal(run.availableCount('forest'),2);
  for(const [id,count] of [['archer1',1],['archer2',2],['archer3',3]]){
    const node=run.tree.nodes.find(n=>n.id===id);
    while(run.points<node.cost)run.kill();
    assert.equal(run.learn(id),true);
    assert.equal(p.archerCount,count);
  }
  createProgress(book,p);
  assert.equal(p.archerCount,0);
});

test('The shadow arrow selects the farthest enemy and rebounds once; dodge reloads it',()=>{
  const p=hero();createProgress(book,p);
  p.traits={shadow:3,longshot:3,rebound:1,reload:2};
  const targets=[foe(20),foe(230),foe(350),foe(461)];
  updateSkills(p,targets,.1);
  // The initial target must be within 460; the bounce can reach beyond it.
  assert.deepEqual(targets.map(t=>t.hp),[50,50,44,44]);
  updateSkills(p,targets,.1);
  assert.equal(targets[2].hp,44);
  startDodge(p,1,0);
  updateSkills(p,targets,.1);
  assert.equal(targets[2].hp,38);
});

test('Burn refreshes without delaying ticks, spreads and explodes only once',()=>{
  const p=hero();createProgress(book,p);
  p.traits={burn:1,scorch:3,flare:4,spread:1};
  const a=foe(10),b=foe(80),c=foe(400),targets=[a,b,c];
  a.hp=6;
  weaponHit(p,a,1,0,targets);
  updateSkills(p,targets,.6);
  weaponHit(p,a,1,0,targets);
  updateSkills(p,targets,.4);
  assert.deepEqual(targets.map(t=>t.hp),[0,45,50]);
  updateSkills(p,targets,3);
  assert.equal(b.hp,43);
  assert.equal(p.burning.size,0);
});

test('Spirits are earned through kills, attack, expire and heal on departure',()=>{
  const p=hero(),run=createProgress(book,p);
  p.traits={spirit:2,soulStrike:2,host:2,farewell:2};
  p.hp=60;
  for(let i=0;i<4;i++)run.kill();
  assert.equal(p.spirits.length,3);
  assert.equal(p.hp,62);
  const target=foe(75);
  updateSkills(p,[target],.4);
  assert.equal(target.hp,38);
  updateSkills(p,[],10);
  assert.equal(p.spirits.length,0);
  assert.equal(p.hp,68);
});

test('Militia independently cover both flanks and follow the hero',()=>{
  const p=hero();createProgress(book,p);
  p.traits={recruit:2,drill:2,reinforce:1,pikes:55};
  const targets=[foe(-250),foe(250)];
  updateSkills(p,targets,.7);
  assert.deepEqual(targets.map(t=>t.hp),[46,46]);
  p.x=100;p.vx=20;
  updateSkills(p,targets,.1);
  assert.equal(p.still,0);
  assert.deepEqual(p.guards.map(g=>g.x),[36,164]);
});

test('Preview is read-only in practice and never bypasses a gate in the arena',()=>{
  for(const practice of [false,true]){
    const run=createProgress(book,hero(),practice);
    assert.equal(run.visit('hellfire',true),practice);
    if(practice)assert.equal(run.learn('skill1'),false);
    assert.equal(run.unlocked('hellfire'),false);
  }
});

test('Each automatic skill fires, respects its cooldown and does not hit reserves',()=>{
  for(const [id,[,,delay]] of Object.entries(skills)){
    const p=hero();createProgress(book,p);p.hp=60;
    p.skills.set(id,{power:4,wait:0});
    const a=foe(50),b=foe(70),c=foe(110),d=foe(140),reserve=foe(40);
    reserve.state='waiting';
    const targets=[a,b,c,d,reserve];
    updateSkills(p,targets,.01);
    const damage=200-a.hp-b.hp-c.hp-d.hp;
    assert.equal(damage,{inferno:16,eclipse:4,dawn:0,curse:16,souls:12,ambush:4,bastion:16,ranks:16,volley:16,hunt:12,comet:16}[id],id);
    assert.equal(reserve.hp,50);
    assert.equal(p.hp,id==='dawn'?64:id==='souls'?63:60);
    assert.equal(p.shieldTime,id==='bastion'?2:0);
    assert.equal(p.skills.get(id).wait,delay);
    updateSkills(p,targets,.1);
    assert.equal(200-a.hp-b.hp-c.hp-d.hp,damage);
  }
});

test('Dodge refreshes ambush and low health and critical bonuses combine',()=>{
  const p=hero();createProgress(book,p);
  p.dodgeBonus=25;p.skills.set('ambush',{power:5,wait:2});
  assert.ok(startDodge(p,1,0));
  assert.ok(Math.abs(p.dodgeCooldown-1.35)<1e-8);
  assert.equal(p.skills.get('ambush').wait,0);
  p.fury=3;p.crit=20;p.hp=49;
  assert.equal(talentDamage(p,2,()=>.1),10);
  p.hp=50;
  assert.equal(talentDamage(p,2,()=>.2),2);
});
