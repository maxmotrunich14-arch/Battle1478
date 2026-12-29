// Add a building here and register its combat role in the wave roster.
export const buildings={
  infantry:{name:'Дома рядовых',color:'#86b8dc',roof:['#26374a','#39536a','#86b8dc']},
  brave:{name:'Казармы храбрецов',color:'#ffb651',roof:['#621f39','#ab3943','#ffb651'],round:2,every:3},
  archer:{name:'Стрельбища',color:'#78ddad',roof:['#143d40','#207269','#78ddad'],round:3,every:2},
  veteran:{name:'Дома ветеранов',color:'#ffda68',roof:['#482954','#805187','#ffda68'],round:5,every:5}
};

export function createDistricts(houses){
  const districts=[...new Set(houses.map(h=>h.gateIndex))].map(gate=>
    houses.filter(h=>h.gateIndex===gate).sort((a,b)=>a.route.length-b.route.length));
  let planned=1;
  function reset(){
    planned=1;
    for(const h of houses){h.role='infantry';h.construction=null}
  }
  reset();
  function update(round,dt){
    while(planned<round){
      planned++;
      for(const [role,rule] of Object.entries(buildings)){
        if(!rule.round||planned<rule.round||(planned-rule.round)%rule.every)continue;
        for(const district of districts){
          const free=district.filter(h=>h.role==='infantry'&&!h.construction);
          // Keep nearby infantry sources at all four gates.
          if(free.length<=Math.max(2,district.length*.45))continue;
          free[1].construction={role,progress:0};
        }
      }
    }
    for(const h of houses){
      const work=h.construction;
      if(!work)continue;
      work.progress+=dt/2;
      if(work.progress>=1){h.role=work.role;h.construction=null}
    }
  }
  function counts(){
    const totals=Object.fromEntries(Object.keys(buildings).map(role=>[role,0]));
    for(const h of houses)totals[h.role]++;
    return totals;
  }
  return {reset,update,counts};
}
