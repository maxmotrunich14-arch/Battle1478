import {arena} from './arena.js';
import {clearRange} from './cover.js';
import {createBoneCurrency} from './boneCurrency.js';

export function initLoot(room){
  room.loot=createBoneCurrency();
}

export const fountainBoneSpacing=84;
const fullTurn=Math.PI*2,fountainRadius=125;
export function fountainPoints(piles,random=Math.random){
  const offset=random()*fullTurn;
  let best=[];
  for(let i=0;i<72;i++){
    const phase=offset+i*fullTurn/72;
    const points=Array.from({length:3},(_,n)=>{
      const angle=phase+n*fullTurn/3;
      return {x:Math.cos(angle)*fountainRadius,y:Math.sin(angle)*fountainRadius};
    }).filter(p=>piles.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=fountainBoneSpacing));
    if(points.length>best.length)best=points;
    if(best.length===3)break;
  }
  return best;
}

export function rainBones(room,now){
  if(now<room.nextDrop||room.loot.piles.length>97||room.loot.piles.filter(p=>p.fountain).length>=9)return;
  const points=fountainPoints(room.loot.piles);
  room.nextDrop=now+(points.length?(room.ffa?8000:40000):1500);
  for(let i=0;i<points.length;i++){
    const born=now+i*180;
    room.loot.piles.push({...points[i],amount:1,fountain:true,born,ready:born+1250});
  }
}

export function heal(p){
  if(p.hp>0&&p.hp<p.maxHp&&(p.infiniteBones||p.bones>=3)&&!p.healed){
    p.healed=true;
    if(!p.infiniteBones)p.bones-=3;
    p.hp=Math.min(p.maxHp,p.hp+20);
  }
}

export function dropBone(room,p,angle,now){
  if(!p.hp||(!p.bones&&!p.infiniteBones)||!Number.isFinite(angle)||now<p.dropReady||room.loot.piles.length>=100)return;
  const distance=Math.min(105,clearRange(p,angle,135)-30);
  const point={x:p.x+distance*Math.cos(angle),y:p.y+distance*Math.sin(angle),radius:30};
  arena.confine(point);
  if(!p.infiniteBones)p.bones--;
  p.dropReady=now+200;
  room.loot.addDrop(point.x,point.y).ready=now+800;
}

export function claimPile(room,owner,index){
  const [pile]=room.loot.piles.splice(index,1);
  if(!owner.infiniteBones)owner.bones+=pile.amount;
  const bonus=!!pile.fountain&&!room.ffa;
  if(bonus)owner.xp=(owner.xp??0)+1;
  (room.pickups??=[]).push({id:owner.id,x:pile.x,y:pile.y,amount:pile.amount,remains:pile.remains,bonus});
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
    if(owner)claimPile(room,owner,i);
  }
}
