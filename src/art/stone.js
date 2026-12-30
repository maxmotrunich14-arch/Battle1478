import {sprite} from './pixels.js';

function block(dot,x,y,w,h,i){
  dot('k',x+1,y,w-2,h);dot('k',x,y+1,w,h-2);
  dot('s',x+1,y+1,w-2,h-3);
  dot(i%3?'m':'#596875',x+1,y+1,w-3,h-5);
  dot('l',x+2,y+1,w-5);
  dot('l',x+1,y+2,1,h-6);
  dot('h',x+2,y+1,2);
  for(let j=0;j<w;j++){
    const px=x+2+(i*11+j*7)%(w-5),py=y+2+(i*3+j*13)%(h-6);
    dot(j%3?'#4b5b68':'#647480',px,py,j%2+1);
  }
  if(i%2){
    const px=x+3+i%(w-7);
    dot('s',px,y,1,3);dot('s',px+1,y+3,1,2);dot('s',px,y+5);
    dot('l',px+2,y+3);
  }
}
export const masonry=Array.from({length:6},(_,i)=>sprite(26,15,dot=>{
  if(i===2||i===5){
    block(dot,0,0,12,15,i);block(dot,11,0,15,15,i+1);
  }else block(dot,0,0,26,15,i);
  if(i%3===1){
    dot('d',0,9,5,2);dot('g',1,8,3,2);dot('g',4,9,3);
    dot('#99a080',2,8,2);
  }
}));
export const gateBlock=(i)=>masonry[i===2?4:i];
export const post=sprite(29,31,dot=>{
  block(dot,0,1,29,30,3);
  block(dot,2,0,25,27,2);
  dot('k',5,3,19,18);dot('d',6,4,17,16);
  for(const x of [6,20])for(const y of [4,17]){
    dot('t',x,y,3,3);dot('b',x,y,2);dot('o',x,y+1,2);
  }
  dot('a',10,4,9,17);dot('r',11,4,7,16);dot('v',12,4,2,15);
  for(let i=-4;i<=4;i++){
    const n=4-Math.abs(i);
    dot('o',14-n,11+i,1+2*n);
    if(n)dot('k',15-n,11+i,2*n-1);
  }
  dot('b',14,9,1,5);dot('w',13,11,3);
});
export const reliquary=sprite(30,122,dot=>{
  dot('k',2,5,26,113);dot('d',4,6,22,110);
  for(const x of [1,22])for(let i=0;i<7;i++)block(dot,x,12+i*14,8,16,i);
  for(let i=0;i<13;i++){
    const y=16+i*7;
    dot('s',8,y,14,3);dot('l',9,y,12);dot('k',9,y+3,12,2);
    dot('m',10,y+1,5);
  }
  for(const y of [0,103]){
    block(dot,1,y,28,19,3);block(dot,4,y+1,22,13,2);
    dot('d',8,y+4,14,6);dot('s',9,y+5,12,4);
    for(const x of [6,22]){dot('o',x,y+5,2,3);dot('b',x,y+5,2)}
  }
  block(dot,0,46,30,31,1);dot('k',3,49,24,22);dot('d',4,50,22,20);
  for(const x of [4,24]){dot('o',x,50,2,20);dot('b',x,50,1,19)}
});
