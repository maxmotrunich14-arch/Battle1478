import {post} from './art/stone.js';
import {boneFragments,skull} from '../classic/src/bones.js';

const tau=2*Math.PI;
// Rebuild the same scatter from the drop position across network snapshots.
export function drawHeap(c,p,age=1,hero=null){
  const seed=p.x*.37+p.y*.71;
  const count=p.remains?11:8;
  for(let i=0;i<count;i++){
    const head=i===count-1;
    const sprite=head?skull:boneFragments[i%3];
    const angle=seed+i*2.4;
    const r=head?4:(p.remains?38:23)*(.75+.25*Math.sin(angle*7));
    const t=hero?1:Math.min(1,age/(head?.58:.3+.05*(i%5)));
    let x=p.x+Math.cos(angle)*r*t;
    let y=p.y+Math.sin(angle)*r*.65*t-(1-t)*(head?46:25)-4*t*(1-t)*(32+13*Math.sin(angle));
    let size=head?3:2.3;
    if(hero){
      const f=Math.min(1,age/(.28+.012*i)),ease=f*f*(3-2*f);
      if(f===1)continue;
      x+=(hero.x-x)*ease;
      y+=(hero.y+8-y)*ease-Math.sin(f*Math.PI)*(36+10*Math.cos(angle));
      size*=1-f*.42;
      c.fillStyle='#fff0c4';c.fillRect(x-2,y-2,4,4);
    }
    c.save();c.imageSmoothingEnabled=false;c.translate(x,y);
    c.rotate((head?.25*Math.sin(seed):angle)+(t-1)*6);
    c.scale(size,size);c.drawImage(sprite,-sprite.width/2,-sprite.height/2);c.restore();
  }
}
// Classic pickup arc; the server has already credited the recipient.
export function drawPickup(c,p,hero,age,scale){
  if(!hero)return;
  if(age<.4)drawHeap(c,p,age,hero);
  if(age<.3)return;
  c.save();
  c.translate(hero.x+42/scale,hero.y-(20+(age-.3)*48)/scale);
  c.scale(1/scale,1/scale);
  c.globalAlpha=Math.min(1,(1.2-age)*3.2);
  c.font='20px "Russo One",Arial,sans-serif';c.lineWidth=4;
  c.strokeStyle='#16131b';c.fillStyle='#f1e2bb';
  c.strokeText('+'+p.amount,0,0);c.fillText('+'+p.amount,0,0);
  c.restore();
}
function halo(c,x,y,r,alpha){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(199,216,226,${alpha})`);
  g.addColorStop(.45,`rgba(112,140,160,${alpha*.6})`);
  g.addColorStop(1,'#869cac00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
export function drawSanctum(c,time){
  c.save();
  halo(c,0,0,180,.31+.06*Math.sin(time*3));
  c.setLineDash([tau*150/24-4,4]);
  c.strokeStyle='#202b36';c.lineWidth=8;
  c.beginPath();c.arc(0,0,150,0,tau);c.stroke();
  c.strokeStyle='#9fafa9';c.lineWidth=3;c.stroke();
  for(let i=0;i<48;i++){
    c.rotate(tau/48);
    c.fillStyle=i%6?'#8199a8':'#d8ceaf';
    if(i%6)c.fillRect(-1,153,2,5);
    else{c.save();c.translate(0,150);c.rotate(Math.PI/4);c.fillRect(-6,-6,12,12);c.restore()}
  }
  c.restore();
  for(let i=0;i<16;i++){
    const t=(time*.55+i*.618)%1,a=i*2.4;
    c.fillStyle=`rgba(199,216,226,${Math.sin(t*Math.PI)})`;
    c.fillRect(142*Math.cos(a)+7*Math.sin(t*6),142*Math.sin(a)-t*35,4,5);
  }
}

export function drawFountain(c,time){
  c.save();
  c.fillStyle='#10172499';c.fillRect(-26,-20,52,54);
  post(c,-26,-26,52,52);
  c.fillStyle='#141922';c.fillRect(-16,-18,32,32);
  c.drawImage(skull,-14,-16,28,28);
  halo(c,0,-2,37,.23+.14*Math.sin(time*2.3));
  for(let i=0;i<12;i++){
    const phase=(time*.65+i/12)%1;
    c.globalAlpha=1-phase;
    c.fillStyle=i%3?'#b9c8cf':'#f0eee1';
    const x=Math.sin(i*7.3+phase*8)*14;
    c.fillRect(x,-27-phase*67,2+(i%2),3+(i%3));
  }
  c.globalAlpha=1;
  c.restore();
}

export function drawDrop(c,p,time,age){
  if(age<0)return;
  if(p.remains)return drawHeap(c,p,age);
  const t=Math.min(1,age/.93);
  const lift=4*t*(1-t)*184;
  const x=p.x*t,y=p.y*t-lift;
  c.save();
  c.fillStyle='#120c18aa';c.beginPath();c.ellipse(x,p.y*t+8,17,6,0,0,tau);c.fill();
  if(t<1){
    halo(c,0,0,145,1-t);
    for(let j=1;j<=9;j++){
      const u=Math.max(0,t-j*.012);
      c.fillStyle=`rgba(218,211,188,${1-j/10})`;
      c.fillRect(p.x*u+5*Math.sin(j*14),p.y*u-736*u*(1-u),5-j*.3,5-j*.3);
    }
  }
  const shock=(age-.93)/.65;
  if(shock>=0&&shock<1){
    c.save();c.globalAlpha=1-shock;
    for(let i=0;i<12;i++){
      const a=i*2.4,r=(40+i%5*13)*shock;
      c.fillStyle=i%2?'#91a9b8':'#eaf1f0';
      c.fillRect(x+Math.cos(a)*r,p.y+Math.sin(a)*r*.55-100*shock*(1-shock),4,5);
    }
    c.restore();
  }
  halo(c,x,y,47+4*Math.sin(time*4),.5);
  if(t<1){
    c.translate(x,y);c.rotate(Math.sign(x)*tau*t);c.imageSmoothingEnabled=false;
    c.drawImage(skull,-15,-15,30,30);
  }
  else drawHeap(c,p,.58*Math.min(1,(age-.93)/.32));
  c.restore();
}
