import {arena} from '../arena.js';
import {formRectangle} from './formation.js';
export const armiesEnabled=false;

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function center(members){
  let x=0,y=0;
  for(const u of members){x+=u.x;y+=u.y}
  return {x:x/members.length,y:y/members.length};
}
const regular=u=>u.hp&&!u.fear&&!u.type.brave&&!u.type.veteran&&!u.type.agitator&&u.type.weapon!=='bow';

export function linkArmy(front,line,heading,dt,random=Math.random){
  const army=line.army?.front===front?line.army:{front,line,groups:[front,line],heading,orders:[]};
  front.army=line.army=army;
  const aim=front.horde?army.heading:front.heading??heading;
  const turn=aim-army.heading;
  army.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*3));
  const eligible=front.line.filter(u=>regular(u)&&u!==front.leader);
  if(!eligible.includes(army.bearer)){
    army.bearer=eligible.length?eligible[Math.floor(random()*eligible.length)]:null;
  }
  for(const group of army.groups)for(const u of group.members){
    u.army=army;u.fearMeter.army=true;
  }
  return army;
}

// Orders are queued for future AI, never executed by the current bearer.
export function queueOrder(issuer,recipient,order){
  if(!issuer.bearer||!recipient.bearer)return false;
  recipient.orders.push({issuer:issuer.bearer,order});
  return true;
}

export function cornerPost(army){
  const {front,bearer,heading}=army;
  if(!bearer)return;
  const others=front.line.filter(u=>u!==bearer);
  if(!others.length)return;
  const nx=Math.cos(heading),ny=Math.sin(heading);
  let rear=Infinity,right=-Infinity;
  for(const u of others){
    const p=u.slot??u;
    rear=Math.min(rear,p.x*nx+p.y*ny);
    right=Math.max(right,p.y*nx-p.x*ny);
  }
  const post={x:nx*rear-ny*(right+108),y:ny*rear+nx*(right+108),radius:bearer.radius};
  arena.confine(post);
  bearer.standardAt=post;
}

// Move the common anchor independently of the rank currently filing through the gate.
export function marchArmy(army,target,dt){
  const pack=army.front,group=pack.line.filter(u=>u!==army.bearer);
  if(!group.length)return;
  const p=army.anchor??=center(group);
  const angle=Math.atan2(target.y-p.y,target.x-p.x);
  const turn=angle-army.heading;
  army.heading+=Math.max(-dt*.7,Math.min(dt*.7,Math.atan2(Math.sin(turn),Math.cos(turn))));
  pack.heading=army.heading;
  const nx=Math.cos(army.heading),ny=Math.sin(army.heading);
  const speed=Math.min(...army.line.members.map(u=>u.type.speed*.6));
  const advance=Math.min(speed*dt,Math.max(0,distance(p,target)-200));
  p.x+=advance*nx;p.y+=advance*ny;
  const width=Math.ceil(group.length/(group.length>12?3:2));
  if(!army.rank||army.rank.length!==group.length||army.rank.some(u=>!group.includes(u))){
    army.rank=group.sort((a,b)=>(b.x-a.x)*nx+(b.y-a.y)*ny);
    for(let i=0;i<group.length;i+=width){
      const row=army.rank.slice(i,i+width).sort((a,b)=>(a.y-b.y)*nx-(a.x-b.x)*ny);
      army.rank.splice(i,row.length,...row);
    }
  }
  pack.phase='march';pack.waiting=false;
  army.rank.forEach((u,i)=>{
    const rank=Math.floor(i/width),size=Math.min(width,group.length-rank*width);
    const across=(i%width-(size-1)/2)*108;
    const back=rank*108;
    const slot={x:p.x-nx*back-ny*across,y:p.y-ny*back+nx*across,radius:u.radius};
    arena.confine(slot);
    slot.step=dt*Math.min(u.type.speed*1.6,speed+distance(slot,u)*2);
    u.slot=slot;
  });
}

// Marshal only soldiers already at this gate. Later recruits use normal entry.
export function musterGate(squad,wave){
  if(wave<=10)return null;
  const ready=squad.members.filter(u=>u.state==='waiting');
  const bows=ready.filter(u=>u.type.weapon==='bow').slice(0,12);
  const foot=ready.filter(u=>u.type.weapon!=='bow');
  if(bows.length<3||foot.length<4||foot.filter(regular).length<2)return null;
  const leader=foot.find(u=>u.type.veteran||u.type.brave)??foot[0];
  const front={members:foot,line:foot,leader},line={members:bows,bearer:bows[2]};
  const army=linkArmy(front,line,Math.atan2(-squad.ny,-squad.nx),0);
  const side=u=>u.y*squad.nx-u.x*squad.ny;
  const order=group=>{
    const sorted=[...group].sort((a,b)=>side(a)-side(b));
    const left=sorted.slice(0,Math.ceil(sorted.length/2)).reverse(),right=sorted.slice(left.length);
    return left.flatMap((u,i)=>right[i]?[u,right[i]]:[u]);
  };
  const troops=[...order(foot),...order(bows)];
  const rows=Math.ceil(troops.length/2);
  for(const [i,u] of troops.entries()){
    const row=Math.floor(i/2),lane=i%2?48:-48;
    u.muster={army,row,lane,gate:squad,goal:squad.at(-130-(rows-row-1)*96,lane),speed:0};
  }
  army.troops=troops;
  squad.muster=army;
  return army;
}

export function marchGate(u,dt){
  const {gate,goal,lane,row}=u.muster;
  const side=u.y*gate.nx-u.x*gate.ny;
  const out=u.x*gate.nx+u.y*gate.ny-arena.radius;
  const before=gate.muster.troops[(row-1)*2+(lane>0?1:0)];
  let dest=goal;
  if(Math.abs(side)>150||Math.abs(side)>80&&out>250)dest=gate.at(310,lane);
  else if(before?.hp&&before.muster){
    const ahead=before.x*gate.nx+before.y*gate.ny-arena.radius;
    const goalOut=goal.x*gate.nx+goal.y*gate.ny-arena.radius;
    dest=gate.at(Math.max(goalOut,ahead+96),lane);
  }
  const gap=distance(u,dest);
  u.muster.speed+=(Math.min(155,gap*8)-u.muster.speed)*(1-Math.exp(-dt*12));
  const k=Math.min(1,dt*u.muster.speed/(gap||1));
  u.x+=(dest.x-u.x)*k;u.y+=(dest.y-u.y)*k;
  u.holding=gap<1;
}

export function finishMuster(army,targets=[]){
  // If the doorway is contested, free the vanguard to fight immediately.
  const inside=army.troops.filter(u=>u.state==='combat'&&u.hp);
  if(army.troops.some(u=>u.state!=='combat')&&
    !inside.some(u=>u.fear||u.hp<=1||targets.some(t=>t.hp&&distance(u,t)<180)))return false;
  const {front,line}=army;
  const fit=u=>u.state==='combat'&&u.hp&&!u.fear&&u.muster;
  const foot=front.members.filter(fit),bows=line.members.filter(fit);
  for(const u of army.troops){
    u.muster.gate.muster=null;
    u.muster=null;u.army=null;u.fearMeter.army=false;
    u.holding=false;
  }
  army.troops=null;
  if(bows.length>=3){
    line.members=bows;
    for(const u of bows)u.line=line;
  }
  if(foot.length<3||bows.length<3){line.army=null;return true}
  const leader=foot.includes(front.leader)?front.leader:foot[0];
  const pack=formRectangle(foot,leader,true);
  pack.heading=army.heading;
  army.front=pack;army.groups=[pack,line];pack.army=army;
  return true;
}
