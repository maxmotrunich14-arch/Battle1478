export const braveLimit=round=>Math.ceil(round/5);

export function waveSize(round,random=Math.random){
  const gateMinimum=gateThreshold(round);
  const growth=Math.floor((round-1)*1.5/4);
  return Math.max(gateMinimum,3+Math.floor(random()*3)+growth);
}
export const gateThreshold=round=>round+2;
export function finishFrightened(fighters){
  const alive=fighters.filter(u=>u.hp>0);
  if(alive.some(u=>u.type.agitator||!(u.fear||u.fearMeter.scared)))return;
  for(const u of alive)u.hp=0;
}
export const houseSpawnInterval=2.5;

export function houseSpawnChance(round){
  if(round<=1)return .10;
  if(round===2)return .15;
  return Math.min(1,.30+(round-3)*.15);
}

export function createHouseSpawner(houses,random=Math.random){
  const clocks=houses.map(home=>({home,left:random()*houseSpawnInterval}));
  return {
    update(dt,contextFor,onSpawn){
      for(const clock of clocks){
        clock.left-=dt;
        while(clock.left<=0){
          clock.left+=houseSpawnInterval;
          const context=contextFor(clock.home);
          if(context&&random()<houseSpawnChance(context.round))onSpawn(clock.home,context);
        }
      }
    }
  };
}

export function prepareSkeleton(u,round){
  u.roundBonus=2*(round-1);
  if(u.type.weapon==='bow')u.roundBonus/=2;
  u.hp=u.maxHp=u.type.hp+u.roundBonus;
  u.fearMeter.changeRole(u.type.weapon==='bow'?10:u.type.fearBase+u.roundBonus);
}

export function createRounds(){
  let round=1,passed=0,gate=1;
  // Reserves need to leave the right building before their wave is active.
  // Only gates scheduled for this round can receive reserves.
  const upcoming=[];
  const turn=from=>(from+(Math.random()<.5?3:1))%4;
  return {
    entryRound(index){
      let offset=0;
      for(let wave=passed;wave<round;wave++){
          if(offset>upcoming.length)upcoming.push(turn(upcoming.at(-1)??gate));
          if((offset?upcoming[offset-1]:gate)===index)return round;
          offset++;
      }
      return null;
    },
    get round(){return round},
    get wave(){return Math.min(passed+1,round)},
    get totalWave(){return round*(round-1)/2+this.wave},
    get gate(){return passed<round?gate:null},
    get nextGate(){
      if(passed===round)return gate;
      if(passed!==round-1)return null;
      if(!upcoming.length)upcoming.push(turn(gate));
      return upcoming[0];
    },
    finishEntry(){
      if(passed===round)return;
      passed++;
      gate=upcoming.shift()??turn(gate);
    },
    cleared(living){return passed===round&&living===0},
    next(living){
      if(!this.cleared(living))return;
      round++;
      passed=0;
    }
  };
}

// Reserve half the roster until this gate becomes the active one.
export function dispatchLimit(size,progress,active){
  return Math.min(active?size:Math.floor(size/2),1+Math.floor(progress));
}
