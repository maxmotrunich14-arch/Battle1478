const fistUrl=new URL('../../../art/weapons/fist.webp',import.meta.url).href;
let fistTexture=null;

function getFist(){
  if(typeof Image==='undefined')return null;
  if(!fistTexture){fistTexture=new Image();fistTexture.src=fistUrl}
  return fistTexture;
}

export function drawFist(c,x,y,scale=1,mirror=false){
  const image=getFist();
  c.save();
  c.translate(x,y);
  if(mirror)c.scale(1,-1);
  if(image?.complete&&image.naturalWidth){
    c.drawImage(image,0,256,992,512,-35*scale,-18*scale,60*scale,36*scale);
    c.restore();
    return;
  }
  c.fillStyle='#171326';c.fillRect(-22*scale,-11*scale,40*scale,22*scale);
  c.fillStyle='#bd566f';c.fillRect(-21*scale,-9*scale,14*scale,18*scale);
  c.fillStyle='#ffc27f';c.fillRect(-7*scale,-9*scale,24*scale,18*scale);
  c.restore();
}
