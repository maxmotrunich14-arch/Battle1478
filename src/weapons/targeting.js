// Pure geometry helpers. Keep combat rules here rather than branching on weapon IDs.
export function isInsideAttackShape(attack,range,hero,target,angle){
  const dx=target.x-hero.x,dy=target.y-hero.y;
  const distance=Math.hypot(dx,dy),radius=target.radius||0;
  if(distance>range+radius)return false;
  const shape=attack?.shape;
  if(shape==='circle')return true;
  if(shape==='line'){
    const forward=dx*Math.cos(angle)+dy*Math.sin(angle);
    const lateral=dy*Math.cos(angle)-dx*Math.sin(angle);
    return forward>=0&&Math.abs(lateral)<=radius+(attack.width??0);
  }
  if(shape==='cone'){
    const forward=dx*Math.cos(angle)+dy*Math.sin(angle);
    return forward>=distance*Math.cos(attack.halfAngle??Math.PI/2)-radius;
  }
  throw new Error(`Unsupported attack shape: ${shape}`);
}
