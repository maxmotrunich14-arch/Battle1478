import {texture} from '../pixels.js';
import {packSprite} from '../pack.js';
const arrowUrl=new URL('../../../art/weapons/arrow.png',import.meta.url).href;

let arrowTexture=null;
function getArrowTexture(){
  if(typeof Image==='undefined')return null;
  if(!arrowTexture){arrowTexture=new Image();arrowTexture.src=arrowUrl}
  return arrowTexture;
}

export function drawBow(c,item,p){
  const active=p!=null;
  const grip=active?43:32,pull=grip-19-39*(p??0);
  const length=item.id==='unit-longbow'?114:item.id==='shortBow'?80:94;
  c.strokeStyle='#806a65';c.lineWidth=1;c.beginPath();
  c.moveTo(grip-16,-length*.46);c.lineTo(pull,0);c.lineTo(grip-16,length*.46);c.stroke();
  c.drawImage(packSprite(item.id)??texture(['poorBow','stringStick'].includes(item.id)?'poorBow':'bow'),grip-23,-length/2,30,length);
  if(active){
    const arrow=getArrowTexture();
    if(arrow?.complete&&arrow.naturalWidth){
      c.imageSmoothingEnabled=false;
      c.drawImage(arrow,pull-2,-7,46,14);
    }
  }
}
