import {sprite,ink} from '../../art/pixels.js';
import {drawNocked} from './arrow.js';

function limb(plain){
  return sprite(16,49,dot=>{
    for(const side of [-1,1]){
      for(let i=0;i<=23;i++){
        const y=24+i*side,x=12-Math.round(11*(i/23)**2)+(i>21?i-21:0);
        const band=i===6||i===7||i===20||i===22;
        dot('k',x-2,y,6);
        dot('a',x-1,y,4);
        dot(band&&!plain?'b':'o',x,y,2);
        dot(band&&!plain?'w':plain?'t':'b',x+2,y);
        if(i<5){dot('k',10,y,6);dot(i%2?'t':'a',11,y,4)}
      }
      dot('k',1,24+24*side,5);
    }
  });
}
const carved=limb(false),simple=limb(true);
export function drawArchery(c,grip,nock,length,loaded,plain=false){
  c.save();
  const tip=grip-18;
  c.beginPath();c.moveTo(tip,-length*.46);c.lineTo(nock,0);c.lineTo(tip,length*.46);
  c.strokeStyle=ink.k;c.lineWidth=3;c.stroke();
  c.strokeStyle=ink.b;c.lineWidth=1.5;c.stroke();
  (plain?simple:carved)(c,grip-25,-length/2,32,length);
  if(loaded)drawNocked(c,nock);
  c.restore();
}

export function drawBowCharge(c,player,progress,minimum,offsetY=-62,size=1){
  const x=-25,y=0,width=50,height=7;
  const ready=progress>=minimum;
  c.save();
  c.translate(player.x,player.y+offsetY);
  c.scale(size,size);
  c.fillStyle='#111625e8';c.fillRect(x,y,width,height);
  c.fillStyle='#f5d49a';c.fillRect(x,y,width,1);
  c.fillStyle=progress>.92?ink.w:ink.u;
  c.fillRect(x+2,y+2,(width-4)*progress,height-4);
  if(ready){
    c.save();
    c.shadowColor='#66ffd4';c.shadowBlur=10;
    c.fillStyle='#82ffe0';
    c.fillRect(x+width*minimum-1,y-3,3,height+6);
    c.restore();
  }
  c.fillStyle=ready?'#e1fff4':'#ffeab8';
  c.fillRect(x+width*minimum,y-2,1,height+4);
  c.fillStyle='#f5d49a';c.fillRect(x+width-1,y,1,height);
  c.restore();
}

export function drawBow(c,item,p){
  const active=p!=null;
  const grip=active?43:32,pull=grip-19-29*(p??0);
  const length=item.id==='unit-longbow'?114:item.id==='shortBow'?80:94;
  drawArchery(c,grip,pull,length,active,['poorBow','stringStick'].includes(item.id));
}
