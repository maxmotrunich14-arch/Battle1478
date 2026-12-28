import {arena} from './arena.js';
import {clearRange} from './cover.js';
import {createBoneCurrency} from './boneCurrency.js';

export function initLoot(room){
  room.loot=createBoneCurrency();
}

export function heal(p){
  if(p.hp>0&&p.hp<p.maxHp&&p.bones>=3&&!p.healed){
    p.healed=true;
    p.bones-=3;
    p.hp=Math.min(p.maxHp,p.hp+20);
  }
}

export function dropBone(room,p,angle,now){
  if(!p.hp||!p.bones||!Number.isFinite(angle)||now<p.dropReady||room.loot.piles.length>=100)return;
  const distance=Math.min(105,clearRange(p,angle,135)-30);
  const point={x:p.x+distance*Math.cos(angle),y:p.y+distance*Math.sin(angle),radius:30};
  arena.confine(point);
  p.bones--;
  p.dropReady=now+200;
  room.loot.addDrop(point.x,point.y).ready=now+800;
}

export function collect(room,players,now){
  const piles=room.loot.piles;
  for(let i=piles.length-1;i>=0;i--){
    const pile=piles[i];
    if(now<pile.ready)continue;
    let best=64,owner;
    for(const p of players){
      const d=Math.hypot(p.x-pile.x,p.y-pile.y);
      if(p.hp&&d<best){best=d;owner=p}
    }
    if(owner){
      owner.bones+=pile.amount;
      piles.splice(i,1);
    }
  }
}
