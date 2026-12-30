export const rounds=3;
export const preparation=12000;
export const roundRewards=[0,1,2,2];
export function roundRewardText(round){
  const amount=roundRewards[round]??0;
  const noun=amount===1?'очко':amount<5?'очка':'очков';
  return `+${amount} ${noun} таланта`;
}
export function rewardRound(room){
  if(!room.round||room.rewarded===room.round)return;
  room.rewarded=room.round;
  const amount=roundRewards[room.round]??0;
  for(const {player} of room.members??[])player.xp=(player.xp??0)+amount;
}
export function finishRound(room,now){
  if(!room.ffa||!room.round||room.result?.final)return;
  const remaining=[...room.members].filter(ws=>ws.player.hp>0);
  if(remaining.length>1)return;
  const final=room.round>=rounds||room.members.size<2;
  if(room.result&&!final)return;
  room.arrows=[];
  rewardRound(room);
  room.result={final,until:final?null:now+4000,
    scores:room.roster.map(({name,dealt,id})=>({name,dealt,id}))};
}
