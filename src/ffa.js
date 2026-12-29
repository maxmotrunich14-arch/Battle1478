export const rounds=6;
export const preparation=12000;
export const upgrades=[
  {key:'haste',name:'Быстрая тетива',value:12,detail:'+12% к скорости натяжения'},
  {key:'speed',name:'Лёгкий шаг',value:14,detail:'+14 к скорости бега'},
  {key:'dodgeBonus',name:'Рефлексы',value:8,detail:'−8% к перезарядке уклона'}
];
export function improve(room,p,key,now){
  const skill=upgrades.find(s=>s.key===key);
  if(!skill||room.result||!room.round||!(now<room.start)||p.choice)return;
  p.choice=key;
  p[key]+=skill.value;
}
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
