// Move between snapshots and ease out timing errors without reversing flight.
export function arrowTip(a,now){
  const seconds=Math.min(2/30,Math.max(0,now-a.received)/1000);
  const correction=Math.max(-.25*a.speed,Math.min(.25*a.speed,a.lag*10));
  const distance=Math.min(a.left+a.lag,seconds*(a.speed+correction));
  return {x:a.x+(distance-a.lag)*a.nx,y:a.y+(distance-a.lag)*a.ny};
}

export function syncArrows(visible,arrows,now){
  const live=new Set();
  for(const a of arrows){
    live.add(a.id);
    const nx=Math.cos(a.angle),ny=Math.sin(a.angle);
    const previous=visible.get(a.id);
    let lag=0;
    if(previous){
      const tip=arrowTip(previous,now);
      lag=Math.min(a.speed*.1,(a.x-tip.x)*nx+(a.y-tip.y)*ny);
    }
    visible.set(a.id,{...a,nx,ny,lag,received:now});
  }
  for(const id of visible.keys())if(!live.has(id))visible.delete(id);
}
