import {texture} from '../pixels.js';
import {centeredSpriteRect,packSprite} from '../pack.js';
import {thrustExtension} from './thrust.js';

export function drawSpear(c,item,p){
  const smooth=t=>t*t*(3-2*t);
  const rest=p==null?1:Math.max(0,1-p/.22,(p-.7)/.3);
  const tilt=smooth(rest);
  c.rotate(-1.09*tilt);c.scale(1-.26*tilt,1-.16*tilt);
  const extent=thrustExtension(p);
  const length=Math.max(92,item.reach+10);
  const tip=length-10-47*(1-extent);
  const y=9-8*extent;
  c.save();c.translate(0,-item.reach*.72*extent);c.rotate(Math.PI/2);
  const width=item.id==='stake'||item.id==='sharpSpear'?15:21;
  const rect=centeredSpriteRect(width,length);
  c.drawImage(packSprite(item.id)??texture(item.id==='stake'?'stake':'spear'),
    rect.x,rect.y,rect.width,rect.height);
  c.restore();
  if(extent>.7){
    c.fillStyle=`rgba(255,233,177,${(extent-.7)*2})`;
    for(const side of [-1,1])c.fillRect(tip-54,y+side*12,36,2);
  }
}
