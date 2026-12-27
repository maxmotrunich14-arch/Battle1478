export const fearRules={
  base:10,variation:2,decaySeconds:5,decay:1,
  firstHit:1,critical:4,nearbyLoss:2,lossRadius:260,disband:5
};

// One roll per unit. Changing roles keeps the individual variation.
export function createFear(base=fearRules.base,random=Math.random){
  const offset=Math.floor(random()*(fearRules.variation*2+1))-fearRules.variation;
  let value=0,elapsed=0,wounded=false;
  return {
    get value(){return value},
    horde:false,
    get threshold(){return (base+offset+(this.horde?4:0))*(this.army?2:1)},
    get scared(){return value>=this.threshold},
    add(points){
      if(Number.isFinite(points)&&points>0)value+=Math.max(0,points-(this.horde?1:0));
    },
    damage(before,after){
      if(after<=0||after>=before)return;
      if(!wounded){this.add(fearRules.firstHit);wounded=true}
      if(before>1&&after<=1)this.add(fearRules.critical);
    },
    tick(dt){
      if(!value)return;
      elapsed+=dt;
      const cycles=Math.floor((elapsed+1e-9)/fearRules.decaySeconds);
      if(!cycles)return;
      value=Math.max(0,value-cycles*fearRules.decay);
      elapsed=value?Math.max(0,elapsed-cycles*fearRules.decaySeconds):0;
    },
    changeRole(nextBase){
      base=nextBase;
      value=elapsed=0;
    }
  };
}

export function nearbyLoss(dead,units){
  for(const u of units){
    if(u.hp>0&&Math.hypot(u.x-dead.x,u.y-dead.y)<=fearRules.lossRadius)
      u.fearMeter?.add(fearRules.nearbyLoss);
  }
}
