import {texture} from '../pixels.js';
import {packSprite} from '../pack.js';
const arrowUrl=new URL('../../../art/weapons/arrow.png',import.meta.url).href;

let arrowTexture=null;
function getArrowTexture(){
  if(typeof Image==='undefined')return null;
  if(!arrowTexture){arrowTexture=new Image();arrowTexture.src=arrowUrl}
  return arrowTexture;
}

export function drawBowCharge(c,player,progress,minimum){
  const x=player.x-25,y=player.y-62,width=50,height=7;
  c.save();
  c.fillStyle='#111625e8';c.fillRect(x,y,width,height);
  c.fillStyle='#f5d49a';c.fillRect(x,y,width,1);
  c.fillStyle=progress>.92?'#8affdb':'#75d8d7';
  c.fillRect(x+2,y+2,(width-4)*progress,height-4);
  c.fillStyle='#ffeab8';c.fillRect(x+width*minimum,y-2,2,height+4);
  c.fillStyle='#f5d49a';c.fillRect(x+width-1,y,1,height);
  c.restore();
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
