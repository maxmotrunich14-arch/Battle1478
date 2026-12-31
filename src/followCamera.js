export function followCamera(camera,target,dt,snap=false){
  const distance=Math.hypot(target.x-camera.x,target.y-camera.y);
  if(snap||!camera.ready||distance>900){
    camera.x=target.x;camera.y=target.y;camera.ready=true;
    return camera;
  }
  const speed=3.2+Math.min(20,distance*.055);
  const blend=1-Math.exp(-speed*Math.max(0,dt));
  camera.x+=(target.x-camera.x)*blend;
  camera.y+=(target.y-camera.y)*blend;
  return camera;
}

// Keep the viewport inside the arena's outer bounds without changing zoom.
// When an axis is wider than the map, center that axis.
export function boundCamera(point,width,height,scale,radius){
  const xLimit=Math.max(0,radius-width/(2*scale));
  const yLimit=Math.max(0,radius-height/(2*scale));
  return {
    x:xLimit?Math.max(-xLimit,Math.min(xLimit,point.x)):0,
    y:yLimit?Math.max(-yLimit,Math.min(yLimit,point.y)):0
  };
}
