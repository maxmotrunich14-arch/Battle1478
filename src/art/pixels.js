// One source pixel = two world units. Cache only immutable, finite variants.
export const ink={
  k:'#141722',d:'#242d38',s:'#394653',m:'#546471',l:'#7d9096',h:'#b1beb9',
  w:'#fff0c9',b:'#dac19a',o:'#ab8153',t:'#765039',a:'#49343a',
  r:'#7b2938',v:'#b44846',f:'#f18958',g:'#65776a',u:'#91c4bb'
};
export function sprite(width,height,paint){
  let tile;
  return (ctx,x,y,w=width*2,h=height*2)=>{
    if(!tile){
      tile=document.createElement('canvas');
      tile.width=width;tile.height=height;
      const c=tile.getContext('2d');
      paint((color,x,y,w=1,h=1)=>{
        c.fillStyle=ink[color]??color;
        c.fillRect(Math.round(x),Math.round(y),w,h);
      });
    }
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(tile,x,y,w,h);
  };
}

export function iconURL(draw,size=64){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  draw(canvas.getContext('2d'));
  return canvas.toDataURL();
}

export const healingFlask=sprite(22,26,d=>{
  d('k',7,0,8,10);d('t',8,1,6,4);d('b',8,1,6);
  d('k',5,4,12,4);d('l',6,5,10,2);d('h',7,5,5);
  d('m',8,7,6,4);d('h',9,7,2,4);
  for(let y=0;y<16;y++){
    const w=[4,6,7,8,9,9,10,10,10,10,9,9,8,7,6,4][y];
    d('k',11-w,10+y,2*w);
    if(y===15)break;
    d(y<5?'m':'r',12-w,10+y,2*w-2);
    if(y>4&&y<13)d('v',13-w,10+y,2*w-5);
    if(y<10)d('h',12-w,10+y,1);
  }
  d('w',6,13,2,3);d('f',5,16,2,2);d('w',10,15,2,7);d('w',8,17,6,2);
});
