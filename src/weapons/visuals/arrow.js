import {sprite} from '../../art/pixels.js';

export const arrowLength=64;
const shaft=sprite(32,9,dot=>{
  dot('k',0,3,31,3);dot('o',0,4,29);dot('b',8,4,15);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const y=4+side*(3-i);
      dot('k',i,y,7);dot(i?'v':'r',i+1,y,4);
      dot('b',i+5,y);
      dot('k',25,y,2+i*2);
      dot(side<0?'h':'m',25,y,1+i*2);
    }
  }
  dot('w',24,4,8);
  dot('t',22,3,2,3);dot('b',22,3,1,2);
});

// The server simulates the tip. Older clients pass a centre 22 units behind it.
export function drawArrow(c,projectile){
  c.save();c.translate(projectile.x,projectile.y-8);c.rotate(projectile.angle);
  shaft(c,22-arrowLength,-9);
  c.restore();
}
export function drawNocked(c,nock){
  shaft(c,nock,-9);
}
