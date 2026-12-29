import { arena, worldScale } from './arena.js';

// Geometry is built in map units; only the public waypoints use world units.
export function buildStreets(roads){
  const nodes=[],byPosition=new Map(),segments=[];
  function node(x,y){
    const key=`${Math.round(x*1000)},${Math.round(y*1000)}`;
    if(!byPosition.has(key)){
      const point={x,y,edges:[],distance:Infinity};
      nodes.push(point);
      byPosition.set(key,point);
    }
    return byPosition.get(key);
  }
  for(const {points} of roads){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
      const steps=Math.ceil(Math.hypot(dx,dy)/18);
      const cuts=Array.from({length:steps+1},(_,k)=>k/steps);
      segments.push({x,y,dx,dy,cuts});
    }
  }
  // Split both roads at each crossing so a unit can turn onto either street.
  for(let i=0;i<segments.length;i++){
    const a=segments[i];
    for(let j=0;j<i;j++){
      const b=segments[j],det=a.dx*b.dy-a.dy*b.dx;
      if(Math.abs(det)<1e-7)continue;
      const x=b.x-a.x,y=b.y-a.y;
      const t=(x*b.dy-y*b.dx)/det,u=(x*a.dy-y*a.dx)/det;
      if(t>=0&&t<=1&&u>=0&&u<=1){a.cuts.push(t);b.cuts.push(u)}
    }
  }
  for(const {x,y,dx,dy,cuts} of segments){
    let prev;
    for(const t of cuts.sort((a,b)=>a-b)){
      const p=node(x+dx*t,y+dy*t);
      if(prev&&p!==prev){
        const length=Math.hypot(p.x-prev.x,p.y-prev.y);
        p.edges.push({to:prev,length});prev.edges.push({to:p,length});
      }
      prev=p;
    }
  }
  // Cache a route through the streets to each gate, not just the closest one.
  const exits=arena.gates.map(({x,y})=>node(x/worldScale,y/worldScale));
  for(const p of nodes)p.toward=[];
  for(const [gate,exit] of exits.entries()){
    const open=[exit],cost=new Map([[exit,0]]);
    while(open.length){
      open.sort((a,b)=>cost.get(b)-cost.get(a));
      const p=open.pop(),distance=cost.get(p);
      if(distance<p.distance){p.distance=distance;p.gate=gate}
      for(const {to,length} of p.edges){
        if(distance+length>=(cost.get(to)??Infinity))continue;
        if(!cost.has(to))open.push(to);
        cost.set(to,distance+length);
        to.toward[gate]=p;
      }
    }
    if(cost.size!==nodes.length)throw Error('Disconnected town street');
  }
  return nodes;
}

// Separating axes for a path segment and an axis-aligned building footprint.
export function crossesLot([ax,ay],[bx,by],lot,pad=9){
  const dx=bx-ax,dy=by-ay,w=lot.w+pad,h=lot.h+pad;
  return Math.abs(lot.x-(ax+bx)/2)<=w+Math.abs(dx)/2&&
    Math.abs(lot.y-(ay+by)/2)<=h+Math.abs(dy)/2&&
    Math.abs((lot.x-ax)*dy-(lot.y-ay)*dx)<=w*Math.abs(dy)+h*Math.abs(dx);
}

export function connectHouse(building,streets,lots){
  const {x,y,size,lot}=building;
  const door=[x,y+72*size],step=[x,y+lot.h+11];
  const clear=(a,b)=>!lots.some(l=>crossesLot(a,b,l));
  if(lots.some(l=>l!==lot&&crossesLot(door,step,l)))return false;
  // Allow the entrance path to go around either corner when the road is behind the house.
  const starts=[[door,step]];
  for(const side of [-1,1]){
    const corner=[x+side*(lot.w+12),step[1]];
    const back=[corner[0],y-lot.h-12];
    if(!clear(step,corner))continue;
    starts.push([door,step,corner]);
    if(clear(corner,back))starts.push([door,step,corner,back]);
  }
  let best=Infinity,entrance,join;
  for(const path of starts){
    const end=path.at(-1);
    let length=0;
    for(let i=1;i<path.length;i++)length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
    for(const p of streets){
      const dx=p.x-end[0],dy=p.y-end[1];
      if(Math.abs(dx)>320||Math.abs(dy)>320)continue;
      const cost=length+Math.hypot(dx,dy);
      if(cost>=best||!clear(end,[p.x,p.y]))continue;
      best=cost;join=p;entrance=[...path,[p.x,p.y]];
    }
  }
  if(!join)return false;
  const world=([x,y])=>({x:x*worldScale,y:y*worldScale});
  const routes=arena.gates.map((_,i)=>{
    const route=entrance.map(world);
    for(let p=join.toward[i];p;p=p.toward[i])route.push(world([p.x,p.y]));
    return route;
  });
  const route=routes[join.gate];
  building.entrance=entrance;
  building.data={id:`house-${Math.round(x)}-${Math.round(y)}`,level:1,
    ...world([x,y]),size,door:route[0],gateIndex:join.gate,route,routes};
  return true;
}
