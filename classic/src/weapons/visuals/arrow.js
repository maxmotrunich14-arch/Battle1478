const arrowUrl=new URL('../../../art/weapons/arrow.png',import.meta.url).href;

let arrowTexture=null;
function getArrowTexture(){
  if(typeof Image==='undefined')return null;
  if(!arrowTexture){arrowTexture=new Image();arrowTexture.src=arrowUrl}
  return arrowTexture;
}

export function drawArrow(c,projectile){
  c.save();c.translate(projectile.x,projectile.y-8);c.rotate(projectile.angle);
  c.imageSmoothingEnabled=false;
  const texture=getArrowTexture();
  if(texture?.complete&&texture.naturalWidth){
    c.drawImage(texture,-22,-11,44,22);
  }else{
    c.strokeStyle=projectile.color||'#ffcf87';c.lineWidth=2;
    c.beginPath();c.moveTo(-18,0);c.lineTo(18,0);c.stroke();
    c.beginPath();c.moveTo(-18,0);c.lineTo(-12,-4);c.moveTo(-18,0);c.lineTo(-12,4);c.stroke();
  }
  c.restore();
}
