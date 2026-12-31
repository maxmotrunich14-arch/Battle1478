export const resourceMaximum=100;
export const manaCost=20,energyCost=50;
export const resourcesEnabled=room=>!!(room.dev||room.solo);
export function resetResources(p){
  p.mana=p.energy=resourceMaximum;
  p.resourceTick=0;
}
export function regenerateResources(p,dt){
  if(!p.hp)return;
  p.resourceTick=(p.resourceTick||0)+dt;
  const ticks=Math.floor(p.resourceTick*10+1e-9);
  if(!ticks)return;
  p.resourceTick=Math.max(0,p.resourceTick-ticks/10);
  p.mana=Math.min(resourceMaximum,p.mana+ticks);
  p.energy=Math.min(resourceMaximum,p.energy+ticks);
}
export function spendMana(p,key){
  if(!p.hp||!['C','V','R'].includes(key)||p.mana<manaCost)return false;
  p.mana-=manaCost;
  return true;
}
