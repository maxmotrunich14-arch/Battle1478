// Weapon hit effects are data-driven. Add a handler here for a new reusable effect.
const handlers={
  heal(effect,{hero,hits,previousHits=0}){
    if(!hits.length)return;
    const perTarget=effect.perTarget??1;
    const amount=Math.min((effect.maxTotal??Infinity)-previousHits*perTarget,hits.length*perTarget);
    if(amount<=0)return;
    hero.hp=Math.min(hero.maxHp??100,hero.hp+amount);
    hero.showHealth();
  }
};

export function applyWeaponEffects(effects,context){
  for(const effect of effects??[]){
    const handler=handlers[effect.type];
    if(!handler)throw new Error(`Unknown weapon effect: ${effect.type}`);
    handler(effect,context);
  }
}
