export const skeletonHitbox={halfWidth:31,halfHeight:42,offsetY:-8};
// Hero sprite collision bounds in world units.
export const playerHitbox={halfWidth:25,halfHeight:35,offsetY:-2.5};

export function separatePlayerFromCircle(player,circle,padding=0){
  const {halfWidth,halfHeight,offsetY}=playerHitbox;
  const dx=player.x-circle.x,dy=player.y+offsetY-circle.y;
  const x=dx-Math.max(-halfWidth,Math.min(dx,halfWidth));
  const y=dy-Math.max(-halfHeight,Math.min(dy,halfHeight));
  const distance=Math.hypot(x,y),radius=circle.radius+padding;
  if(distance>=radius)return;
  if(distance>0){
    player.x+=x*(radius-distance)/distance;
    player.y+=y*(radius-distance)/distance;
  }else if(halfWidth-Math.abs(dx)<halfHeight-Math.abs(dy)){
    player.x=circle.x+(dx<0?-1:1)*(halfWidth+radius);
  }else{
    player.y=circle.y-offsetY+(dy<0?-1:1)*(halfHeight+radius);
  }
}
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
