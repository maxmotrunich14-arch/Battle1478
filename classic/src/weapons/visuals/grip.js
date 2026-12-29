import {texture} from '../pixels.js';
export function blade(c,item,p){
  const active=p!=null,extent=active?Math.sin(Math.PI*p**.68):0;
  const sword=item.attack.visual==='sword';
  const ease=t=>t*t*(3-2*t);
  const angle=!active?-.94:p<.12?-.94-.32*ease(p/.12)
    :p<.64?-1.26+2.62*ease((p-.12)/.52)
      :1.36-2.3*ease((p-.64)/.36);
  const x=26+extent*14,y=10+Math.sin(angle)*extent*14;
  if(sword&&active&&p<.72){
    c.save();c.globalAlpha=extent*.65;
    for(const [delta,width,color] of [[0,9,'#f2aa6655'],[3,3,'#fff2bb']]){
      c.beginPath();c.arc(0,0,Math.max(1,item.reach-8+delta),Math.max(-1.35,angle-.86),angle);
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    c.restore();
  }
  c.save();c.translate(x,y);c.rotate(angle+Math.PI/2);
  const sprite=texture(sword?'rustySword':'sword');
  const length=sword?Math.max(39,item.reach-37):Math.max(52,item.reach-20);
  c.drawImage(sprite,-20,-length,40,length*32/26);
  c.restore();
}

export function drawBook(c,item,p){
  const lift=p==null?0:Math.sin(Math.PI*p**.68);
  const x=29+lift*12,y=11-lift*29;
  c.save();c.translate(x,y);c.rotate(-.12+lift*.12);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.fillStyle='#160f28';c.fillRect(-2,-16,28,34);
    c.fillStyle='#8440a1';c.fillRect(0,-13,23,28);
    c.fillStyle='#ffe9bb';c.fillRect(2,-15,18,24);
    c.fillStyle='#a26c72';
    for(let i=0;i<4;i++)c.fillRect(5,-11+i*5,i===3?6:12,2);
    c.restore();
  }
  c.fillStyle='#efb446';c.fillRect(-3,2,5,18);c.restore();
}
