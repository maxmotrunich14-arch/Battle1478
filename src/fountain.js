import {drawBone} from './boneCurrency.js';

const tau=2*Math.PI;
function halo(c,x,y,r,alpha){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(255,187,66,${alpha})`);
  g.addColorStop(.45,`rgba(255,91,12,${alpha*.6})`);
  g.addColorStop(1,'#ff460000');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
export function drawSanctum(c,time){
  c.save();c.scale(1,1.45);
  halo(c,0,0,190,.66+.12*Math.sin(time*3));
  for(const r of [143,150,161]){
    c.strokeStyle=r===150?'#ffbf63':'#dd642c';c.lineWidth=r===150?3:2;
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  }
  c.rotate(time*.12);
  for(let i=0;i<48;i++){
    c.rotate(tau/48);
    c.fillStyle=i%6?'#ffae4c':'#fff2b2';
    if(i%6)c.fillRect(-1,153,2,5);
    else{c.save();c.translate(0,150);c.rotate(Math.PI/4);c.fillRect(-6,-6,12,12);c.restore()}
  }
  c.restore();
  for(let i=0;i<36;i++){
    const t=(time*.55+i*.618)%1,a=i*2.4;
    c.fillStyle=`rgba(255,193,82,${Math.sin(t*Math.PI)})`;
    c.fillRect(142*Math.cos(a)+7*Math.sin(t*6),201*Math.sin(a)-t*55,4,5);
  }
}

export function drawDrop(c,p,time,age){
  if(age<0)return;
  const t=Math.min(1,age/.93),bounce=Math.min(1,Math.max(0,(age-.93)/.32));
  const lift=4*t*(1-t)*184+Math.sin(bounce*Math.PI)*20;
  const x=p.x*t,y=p.y*t-lift;
  c.save();
  c.fillStyle='#120c18aa';c.beginPath();c.ellipse(x,p.y*t+8,17,6,0,0,tau);c.fill();
  if(t<1){
    halo(c,0,0,145,1-t);
    for(let j=1;j<=15;j++){
      const u=Math.max(0,t-j*.012);
      c.fillStyle=`rgba(255,${220-j*8},76,${1-j/16})`;
      c.fillRect(p.x*u+5*Math.sin(j*14),p.y*u-736*u*(1-u),8-j*.4,7-j*.35);
    }
  }
  const shock=(age-.93)/.65;
  if(shock>=0&&shock<1){
    c.save();c.globalAlpha=1-shock;
    c.strokeStyle='#ffe699';c.lineWidth=3;
    c.beginPath();c.ellipse(x,p.y,12+shock*60,6+shock*30,0,0,tau);c.stroke();
    for(let i=0;i<22;i++){
      const a=i*2.4,r=(40+i%5*13)*shock;
      c.fillStyle=i%2?'#ff9938':'#fff2be';
      c.fillRect(x+Math.cos(a)*r,p.y+Math.sin(a)*r*.55-100*shock*(1-shock),4,5);
    }
    c.restore();
  }
  halo(c,x,y,47+4*Math.sin(time*4),.85);
  drawBone(c,x,y+3*Math.sin(time*3+x),Math.sign(x)*(tau*t-.65),2.5);
  c.restore();
}
