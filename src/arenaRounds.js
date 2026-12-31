export const arenaRounds=4;
export function scoreMatch(room){
  const scores=Array.from(room.members??[],({player:p})=>({id:p.id,name:p.name,wins:p.wins||0}))
    .sort((a,b)=>b.wins-a.wins);
  const result=room.result;
  result.scores=scores;
  result.final=room.round>=(room.roundLimit??arenaRounds);
  if(!result.final||room.solo||!scores.length)return;
  if(scores[0].wins===scores[1]?.wins){
    room.roundLimit=room.round+2;
    result.extended=true;
    result.final=false;
  }else result.champion=scores[0];
}

export function prepare(room){
  room.start=Infinity;
  room.ready=new Set();
  for(const {player:p} of room.members){
    p.speed=186;
  }
}

export function phase(room,now){
  if(room.ffa||!room.round||room.result)return;
  if(room.start===Infinity)return 'ready';
  if(now<room.start)return 'count';
}

export function checkReady(room,now){
  if(phase(room,now)!=='ready'||room.ready.size!==room.members.size)return;
  room.closed=true;
  room.start=now+(room.countMs??3000);
  room.nextDrop=room.start+4500;
  return true;
}
