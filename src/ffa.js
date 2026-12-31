export const rounds=3;
export const preparation=12000;
export function finishRound(room,now){
  if(!room.ffa||!room.round||room.result?.final)return;
  const remaining=[...room.members].filter(ws=>ws.player.hp>0);
  if(remaining.length>1)return;
  const final=room.round>=rounds||room.members.size<2;
  if(room.result&&!final)return;
  room.arrows=[];
  room.result={final,until:final?null:now+4000,
    scores:room.roster.map(({name,dealt,id})=>({name,dealt,id}))};
}
