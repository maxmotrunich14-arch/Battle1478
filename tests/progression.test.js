import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateTree,validateBook,loadBook,createProgress,attackStats,assignUnlock} from '../src/progression/model.js';
import {paths} from '../src/progression/schools.js';
import {applyWeaponEffects} from '../src/weapons/effects.js';

function example(){
  const nodes=['root','damage','health','leech','haste','armor','speed'].map((effect,i)=>({
    id:effect,name:effect,x:i*100,y:0,effect,value:i?10:0,cost:i===2?2:i?1:0
  }));
  const links=nodes.slice(1).map((n,i)=>[nodes[i].id,n.id]);
  return {nodes,links};
}
const hero=()=>({hp:100,showHealth(){}});
test('Unlimited arena points keep prerequisites, real earnings and learned talents',()=>{
  const run=createProgress(example(),hero());
  run.setUnlimited(true);
  assert.equal(run.points,Infinity);
  assert.equal(run.learn('health'),false);
  assert.ok(run.learn('damage'));
  assert.ok(run.learn('health'));
  for(let i=0;i<5;i++)run.kill();
  run.setUnlimited(false);
  assert.equal(run.points,2);
  assert.equal(run.learn('health'),false);
  assert.ok(run.learn('leech'));
  assert.equal(run.points,1);
});
test('Map distinguishes learned, affordable and future talents as points change',()=>{
  const tree=example(),run=createProgress(tree,hero());
  const [,first,next]=tree.nodes;
  assert.equal(run.status(first),'ready');
  assert.equal(run.status(next),'later');
  run.learn(first.id);
  assert.equal(run.status(first),'learned');
  assert.equal(run.status(next),'later');
  for(let i=0;i<10;i++)run.kill();
  assert.equal(run.status(next),'ready');
});
test('Source tree validates and every node can be reached',()=>{
  const tree=JSON.parse(readFileSync(new URL('../src/progression/tree.json',import.meta.url),'utf8'));
  const book=validateBook(tree);
  assert.deepEqual(validateBook(book),book);
  assert.equal(Object.keys(book).length,16);
});
test('All classes require general talents and subclasses require their own class talents',()=>{
  for(const [id,path] of paths){
    if(id==='general')continue;
    const book=validateBook(example());
    assignUnlock(book.general,path.parent??id,book.general.nodes[1]);
    if(path.parent)assignUnlock(book[path.parent],id,book[path.parent].nodes[1]);
    const run=createProgress(book,hero(),true);
    assert.equal(run.visit(id),false);
    assert.ok(run.learn('damage'));
    if(path.parent){
      assert.equal(run.visit(id),false);
      assert.ok(run.visit(path.parent));
      assert.ok(run.learn('skill1'));
    }
    assert.ok(run.visit(id),path.name);
    if(path.parent)assert.ok(run.unlocked(path.parent));
  }
});
test('Explicit class and subclass requirements are cumulative, even in practice',()=>{
  const tree=example();
  assignUnlock(tree,'knight',tree.nodes[2]);
  assignUnlock(tree,'militia',tree.nodes[1]);
  assert.throws(()=>validateBook(tree));
  const migrated=loadBook(tree);
  assert.deepEqual(loadBook(migrated),migrated);
  const run=createProgress(migrated,hero(),true);
  assert.ok(run.learn('damage'));
  assert.equal(run.visit('militia'),false);
  assert.match(run.requirement('militia'),/health/);
  assert.ok(run.learn('health'));
  assert.ok(run.visit('knight'));
  assert.equal(run.visit('militia'),false);
  assert.match(run.requirement('militia'),/Закалка/);
  assert.ok(run.learn('skill1'));
  assert.ok(run.visit('militia'));
  assert.equal(run.visit('bandit'),false);
  assert.equal(run.requirement('bandit'),'Запечатано');
});
test('Branches share currency but keep independent skills and reset on a new run',()=>{
  const tree=example(),player=hero();
  tree.nodes[1].unlocks=['knight'];
  const book=validateBook(tree);
  book.knight.nodes[1].unlocks=['militia'];
  const run=createProgress(book,player);
  run.learn('damage');run.visit('knight');
  assert.equal(run.learn('skill1'),false);
  for(let i=0;i<5;i++)run.kill();
  assert.ok(run.learn('skill1'));
  assert.equal(run.points,0);
  assert.equal(run.schoolId,'knight');
  assert.ok(run.visit('militia'));
  assert.ok(!run.learned.has('skill1'));
  run.visit('knight');
  assert.ok(run.learned.has('skill1'));
  const fresh=createProgress(tree,hero());
  assert.ok(!fresh.unlocked('knight'));
  assert.ok(!fresh.studied('knight'));
});
test('Editor reassignment removes old unlocks. Invalid or nested gates are rejected',()=>{
  const book=validateBook(example()),[root,first,second]=book.general.nodes;
  assignUnlock(book.general,'knight',first);
  assignUnlock(book.general,'knight',second);
  assert.equal(first.unlocks,undefined);
  assert.deepEqual(second.unlocks,['knight']);
  for(const target of ['knight','bandit','general','invalid']){
    first.unlocks=[target];assert.throws(()=>validateBook(book));
  }
  delete first.unlocks;
  root.unlocks=['mage'];assert.throws(()=>validateBook(book));
  delete root.unlocks;
  book.knight.nodes[1].unlocks=['mage'];assert.throws(()=>validateBook(book));
  book.knight.nodes[1].unlocks=['forest'];assert.throws(()=>validateBook(book));
  book.knight.nodes[1].unlocks=['militia'];
  book.militia.nodes[1].unlocks=['bandit'];assert.throws(()=>validateBook(book));
});
test('Reject invalid imports, disconnected branches, repeated links and unknown effects',()=>{
  for(const corrupt of [
    t=>t.links.pop(),t=>t.links.push(['damage','root']),t=>t.links.push(['root','unknown']),
    t=>t.nodes[1].cost=-1,t=>t.nodes[1].id='root',t=>t.nodes[1].effect='script',
    t=>t.nodes[1].value=Infinity,t=>t.nodes[0].effect='haste'
  ]){
    const tree=example();corrupt(tree);assert.throws(()=>validateTree(tree));
  }
});
test('Follow connections in either direction, pay once, earn one point every five kills',()=>{
  const tree=example(),player=hero();
  tree.links[0].reverse();
  const run=createProgress(tree,player);
  assert.equal(run.learn('health'),false);
  assert.equal(run.learn('damage'),true);
  assert.equal(run.learn('damage'),false);
  assert.equal(run.points,0);
  for(let i=0;i<9;i++)run.kill();
  assert.equal(run.points,1);
  assert.equal(run.learn('health'),false);
  run.kill();assert.ok(run.learn('health'));
  assert.equal(run.points,0);
  assert.equal(player.maxHp,110);
  assert.equal(player.hp,110);
});
test('Practice still requires a path; bonuses apply to attacks and reset each run',()=>{
  const tree=example(),player=hero(),run=createProgress(tree,player,true);
  assert.equal(run.learn('speed'),false);
  for(const n of tree.nodes.slice(1))assert.ok(run.learn(n.id));
  assert.equal(run.points,Infinity);
  assert.equal(player.speed,196);
  assert.equal(player.armor,10);
  const weapon={damage:[2,4],duration:1.1};
  assert.deepEqual(attackStats(weapon,player),{damage:[12,14],duration:1});
  assert.deepEqual(weapon.damage,[2,4]);
  player.hp=102;run.kill();assert.equal(player.hp,110);
  player.hp=0;run.kill();assert.equal(player.hp,0);
  const fresh=createProgress(tree,player);
  assert.equal(fresh.points,1);
  assert.equal(player.maxHp,100);
  assert.equal(player.damageBonus+player.leech+player.armor+player.haste,0);
});
test('Weapon healing respects the new maximum health',()=>{
  const player={...hero(),maxHp:140,hp:135};
  applyWeaponEffects([{type:'heal',perTarget:10}],{hero:player,hits:[{}]});
  assert.equal(player.hp,140);
});
