const tau=Math.PI*2;
export function drawShift(c,p,now){
  const t=Math.max(0,(now-p.shift.start)/950);
  if(t>=1){delete p.shift;return}
  c.save();
  c.translate(p.x,p.y);
  c.globalAlpha*=Math.sin(t*Math.PI);
  c.strokeStyle=c.fillStyle=p.branch==='mage'?'#dcc1ff':'#ffdf88';
  c.shadowColor=c.strokeStyle;c.shadowBlur=9;c.lineWidth=2;
  c.beginPath();c.ellipse(0,30-76*t,24+12*Math.sin(t*Math.PI),8,0,0,tau);c.stroke();
  for(let i=0;i<16;i++){
    const a=i*tau/16+t*2;
    c.fillRect(Math.cos(a)*(22+20*t),31+Math.sin(a)*11-(66+i%5*12)*t,3,5);
  }
  c.restore();
}

export function drawTrail(c,points,now,camera,scale){
  c.save();
  for(const q of points){
    if(Math.abs(q.x-camera.x)*scale>innerWidth/2+40||Math.abs(q.y-camera.y)*scale>innerHeight/2+40)continue;
    const lit=now-q.born>=5000;
    c.save();c.translate(q.x,q.y+23);
    c.rotate(q.angle);
    c.fillStyle=lit?'#ffda44':'#b4a575';
    c.globalAlpha=lit?.93:.64;
    if(lit){c.shadowColor='#ffbf10';c.shadowBlur=10}
    for(const y of [-5,5]){
      const x=y<0?-12:1;
      c.fillRect(x,y-2,3,5);c.fillRect(x+5,y-2,6,5);
    }
    c.restore();
  }
  c.restore();
}

export function drawDarkness(c,p,now,scale,left,radius=400){
  c.save();c.translate(p.x,p.y);
  const g=c.createRadialGradient(0,0,radius*.69,0,0,radius);
  g.addColorStop(0,'#08041800');g.addColorStop(.6,'#190e37a8');g.addColorStop(1,'#000');
  c.fillStyle=g;
  c.fillRect(-innerWidth/scale,-innerHeight/scale,2*innerWidth/scale,2*innerHeight/scale);
  c.strokeStyle='#b28cff';c.lineWidth=3;
  for(let i=0;i<28;i++){
    const a=i*tau/28+now*.00022,r=radius-19+9*Math.sin(i*7+now*.003);
    c.globalAlpha=.16+.32*Math.min(1,left/900);
    c.beginPath();c.arc(0,0,r,a,a+.03+i%4*.027);c.stroke();
  }
  c.restore();
}

export function drawNight(c,camera,scale,left,overview){
  const w=innerWidth/scale,h=innerHeight/scale;
  const fade=Math.min(1,left/1700,(10000-left)/550);
  c.save();
  if(!overview)c.translate(camera.x,camera.y);
  c.globalAlpha=Math.max(0,fade*fade*(3-2*fade));
  const sky=c.createLinearGradient(0,-h*.5,0,h*.5);
  sky.addColorStop(0,'#070525bc');sky.addColorStop(1,'#070e26a0');
  c.fillStyle=sky;c.fillRect(-w,-h,w*2,h*2);
  if(left<1700){
    c.globalAlpha=.26*Math.sin(Math.PI*left/1700);
    const glow=c.createRadialGradient(-w*.28,-h*.54,0,-w*.28,-h*.54,w*.87);
    glow.addColorStop(0,'#ffe8af');glow.addColorStop(.5,'#c995c175');glow.addColorStop(1,'#916cff00');
    c.fillStyle=glow;c.fillRect(-w,-h,w*2,h*2);
  }
  c.restore();
}

export function drawMist(c,p,now){
  c.save();c.translate(p.x,p.y);
  for(let i=0;i<6;i++){
    const t=i*2.4+now*.003;
    const x=Math.cos(t)*12-p.vx*i*.04,y=Math.sin(t)*19-p.vy*i*.04;
    const g=c.createRadialGradient(x,y,0,x,y,48);
    g.addColorStop(0,'#68588666');g.addColorStop(.38,'#100d26aa');g.addColorStop(1,'#09071900');
    c.fillStyle=g;c.fillRect(x-48,y-48,96,96);
  }
  c.restore();
}

export function drawMagic(c,p,age){
  const {wave,monsters,marked,afraid,slowed}=p.target;
  c.save();
  if(wave){
    const t=Math.max(0,Math.min(1,(age+wave.age)/600));
    c.globalAlpha=1-t;c.strokeStyle='#dbabff';c.shadowColor='#932aff';c.shadowBlur=16;
    for(const [r,w] of [[1500,6],[1460,18],[1370,3]]){
      c.lineWidth=w;c.beginPath();c.arc(wave.x,wave.y,r*t,0,tau);c.stroke();
    }
    c.globalAlpha=1;c.shadowBlur=0;
  }
  if(marked||afraid||slowed){
    c.strokeStyle=marked?'#ff8165':'#cc90ff';c.lineWidth=3;
    c.beginPath();c.ellipse(p.x,p.y+28,36,13,0,0,tau);c.stroke();
    c.font='bold 18px system-ui';c.textAlign='center';c.fillStyle=c.strokeStyle;
    c.fillText(afraid?'Страх':marked?'Метка':'−40%',p.x,p.y+62);
  }
  for(const g of monsters||[]){
    c.save();c.translate(g.x,g.y);
    c.shadowColor='#ad69ff';c.shadowBlur=10;
    c.fillStyle='#170d2c';c.strokeStyle='#bf8afb';c.lineWidth=2;
    c.beginPath();c.moveTo(-18,-22);
    for(const [x,y] of [[-6,-13],[6,-13],[18,-22],[16,5],[9,16],[4,10],[0,21],[-6,12],[-13,17],[-17,4]])c.lineTo(x,y);
    c.closePath();c.fill();c.stroke();
    c.fillStyle='#eeccff';c.fillRect(-11,-4,7,5);c.fillRect(4,-4,7,5);
    c.fillStyle='#a960e2';c.fillRect(-4,5,8,3);
    c.restore();
  }
  c.restore();
}
