// Item balance lives in the weapon catalog; this module only owns run inventory.
import {items,weapons,starters,maxRank,weaponStats} from './weapons/catalog.js';
export {items,weapons,maxRank,weaponStats};

export function createInventory(wallet,shop=null){
  const ranks=new Map([['fist',1]]);
  let equipped='fist',visit=null,visits=0;
  const gear=id=>(shop?.stats??weaponStats)(id,ranks.get(id)??1);
  function arrive(wave,school){
    if(visit)return;
    visits++;
    if(shop){
      visit={wave,number:visits,...shop.stock(wave,ranks),healCost:Math.max(1,Math.round(wallet.available*.18)),healed:false};
      return;
    }
    const specialty=visits===1?null:
      school&&school!==items[equipped].school?weapons.find(id=>items[id].school===school):
      weapons.includes(equipped)?equipped:null;
    const budget=wallet.available;
    const price=ratio=>Math.max(1,Math.round(budget*ratio));
    const offers=visits===1?starters.map(id=>({id,cost:items[id].starterCost,rank:1})):
      weapons.filter(id=>!ranks.has(id)).map(id=>({
      id,cost:price(items[id].price*(specialty===id ? .75 : 1)),rank:1
    }));
    if(specialty&&ranks.has(specialty)&&ranks.get(specialty)<maxRank){
      offers.unshift({id:specialty,cost:price(.4),rank:ranks.get(specialty)+1});
    }
    visit={wave,number:visits,specialty,budget,offers,healCost:price(.18),healed:false};
  }
  function buy(id){
    const offer=visit?.offers.find(o=>o.id===id);
    if(!offer||offer.rank!==(ranks.get(id)??0)+1)return false;
    if(shop){
      if(!shop.purchase(offer,wallet))return false;
      visit.offers=[];
    }else if(!wallet.spend(offer.cost))return false;
    ranks.set(id,offer.rank);
    equipped=id;
    return true;
  }
  function heal(hero){
    if(!visit||visit.healed||hero.hp>=(hero.maxHp??100)||!wallet.spend(visit.healCost))return false;
    visit.healed=true;
    hero.hp=Math.min(hero.maxHp??100,hero.hp+35);
    hero.showHealth();
    return true;
  }
  return {arrive,buy,heal,gear,
    equip(id){if(ranks.has(id))equipped=id},
    leave(){visit=null},
    get visit(){return visit},
    get current(){return gear(equipped)},
    get owned(){return Array.from(ranks.keys(),gear)}
  };
}
