// Physical ranged weapons only. Roll once per draw, independent of frame rate.
export function createShooter(random=Math.random,{duration:interval=2,damage:[low,high]=[3,6],misfireChance=.01}={}){
  let elapsed=0,release=0,waiting=0,aim=0,slip=false;
  return {
    get progress(){return elapsed/interval},
    get sad(){return waiting>0},
    update(dt,angle,held){
      if(waiting>0){
        waiting=waiting-dt<1e-9?0:waiting-dt;
        return;
      }
      if(angle!=null)aim=angle;
      if(held!==undefined){
        const charge=Math.min(1,elapsed/interval);
        if(held){
          elapsed=Math.min(interval,elapsed+dt);
          return;
        }
        slip=random()<misfireChance;
        const fullDamage=slip?0:low+Math.floor(random()*(high-low+1));
        const damage=slip?1:fullDamage*charge;
        if(slip)waiting=2;
        elapsed=0;
        return {angle:slip?aim+(random()-.5)*40*Math.PI/180:aim,damage,charge};
      }
      if(!release){
        if(angle==null)return;
        slip=random()<misfireChance;
        release=slip?interval*(.3+.6*random()):interval;
      }
      elapsed+=dt;
      if(elapsed+1e-9<release)return;
      if(!slip&&angle==null){elapsed=interval;return}
      elapsed=slip?0:Math.max(0,elapsed-interval);
      release=0;
      if(slip){
        waiting=2;
        return {angle:aim+(random()-.5)*40*Math.PI/180,damage:1};
      }
      return {angle:aim,damage:low+Math.floor(random()*(high-low+1))};
    }
  };
}
