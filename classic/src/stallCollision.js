// The hero can overlap the front fascia while standing in front of the counter.
const clearance={left:-285,right:440,top:-278,bottom:80};

export function stallFootprint(stall,scale){
  return {
    left:stall.x+clearance.left*scale,right:stall.x+clearance.right*scale,
    top:stall.y+clearance.top*scale,bottom:stall.y+clearance.bottom*scale
  };
}

// Resolve a circular body against the stall's footprint, including rounded corners.
// Also handles the stall appearing on top of an existing body.
export function keepOutside(body,box){
  const {left,right,top,bottom}=box;
  const x=Math.max(left,Math.min(right,body.x));
  const y=Math.max(top,Math.min(bottom,body.y));
  const dx=body.x-x,dy=body.y-y;
  const distance=Math.hypot(dx,dy);
  if(distance>=body.radius)return;
  let nx,ny,depth;
  if(distance){
    nx=dx/distance;ny=dy/distance;depth=body.radius-distance;
  }else{
    const nearest=Math.min(bottom-y,y-top,x-left,right-x);
    if(nearest===bottom-y){nx=0;ny=1}
    else if(nearest===y-top){nx=0;ny=-1}
    else{nx=nearest===x-left?-1:1;ny=0}
    depth=nearest+body.radius;
  }
  body.x+=nx*depth;body.y+=ny*depth;
  const inward=(body.vx??0)*nx+(body.vy??0)*ny;
  if(inward<0){body.vx-=inward*nx;body.vy-=inward*ny}
}
