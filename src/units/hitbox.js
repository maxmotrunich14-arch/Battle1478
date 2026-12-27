export const skeletonHitbox={halfWidth:31,halfHeight:42,offsetY:-8};
// Hero sprite collision bounds in world units.
export const playerHitbox={halfWidth:25,halfHeight:35,offsetY:0};
const compact={halfWidth:11,halfHeight:13,offsetY:-8};
export const bodyShape=u=>u.pack?.formation==='rectangle'&&!u.pack.horde?compact:skeletonHitbox;

export function insideTowerFront(side,out,radius){
  return out>=-radius&&out<250+radius&&Math.abs(side)<200+radius;
}

export function rectangleOverlap(a,b,shape){
  // Marching files can cross to reach their slots without displacing the
  // commander and dragging their own formation away from the target.
  if(a.pack?.formation==='rectangle'&&a.pack===b.pack&&!a.pack.horde&&a.slot&&b.slot)return null;
  const first=shape??bodyShape(a),second=shape??bodyShape(b);
  const dx=b.x-a.x,dy=b.y-a.y;
  const overlapX=first.halfWidth+second.halfWidth-Math.abs(dx);
  const overlapY=first.halfHeight+second.halfHeight-Math.abs(dy);
  if(overlapX<=0||overlapY<=0)return null;
  if(overlapX<overlapY)return {axis:'x',overlap:overlapX,direction:dx<0?-1:1};
  return {axis:'y',overlap:overlapY,direction:dy<0?-1:1};
}
