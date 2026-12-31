import {spawnCopy,reviveCopy} from './duel.js';

// Targets are server-owned copies. Negative IDs keep them out of player slots.
export function createDevTargets(){
  return [
    ['Ближний',-360,0],
    ['Средний',-210,-230],
    ['Дальний',90,300],
    ['Бегун',-440,255]
  ].map(([name,x,y],i)=>({...spawnCopy(0,0),id:-10-i,name,x,y}));
}

export function stepDevTargets(targets,now,dt){
  for(const target of targets)reviveCopy(target,now);
  const runner=targets[3];
  if(!runner.hp)return;
  runner.vx??=130;
  runner.x+=runner.vx*dt;
  if(runner.x>=-270||runner.x<=-610){
    runner.x=Math.max(-610,Math.min(-270,runner.x));
    runner.vx*=-1;
  }
  runner.aim=runner.vx>0?0:Math.PI;
}
