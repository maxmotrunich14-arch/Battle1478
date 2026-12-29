export const TAU = Math.PI * 2;
export const worldScale=2;
export const floorRadius=600;
// Distance to first wall contact along a unit direction, including long frames.
export function wallDistance(p,nx,ny,padding=0){
  const remaining=(arena.radius-padding)**2-p.x*p.x-p.y*p.y;
  if(remaining<=0)return 0;
  const dot=p.x*nx+p.y*ny;
  return Math.sqrt(dot*dot+remaining)-dot;
}
export const arena = {
  radius: floorRadius*worldScale,
  gates: Array.from({length:4}, (_,i) => ({
    angle:i*TAU/4, x:floorRadius*worldScale*Math.sin(i*TAU/4), y:-floorRadius*worldScale*Math.cos(i*TAU/4)
  })),
  fires: [],
  confine(body) {
    const distance = Math.hypot(body.x,body.y);
    const limit = this.radius-body.radius;
    if(distance>limit){
      body.x *= limit/distance;
      body.y *= limit/distance;
    }
  }
};

// Bake the masonry, plants and inlays once, independently of the camera.
export function buildArena(){
  const map=document.createElement('canvas');
  map.width=map.height=2700;
  const c=map.getContext('2d');
  c.translate(1350,1350);
  c.scale(1.5,1.5);
  let seed=4932;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=a=>a[Math.floor(random()*a.length)];
  function rect(x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function path(points,color,width=0){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function ring(r,color,width=0){
    c.beginPath();c.arc(0,0,r,0,TAU);
    if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function radial(n,draw,offset=0){
    for(let i=0;i<n;i++){
      c.save();c.rotate(offset+i*TAU/n);draw(i);c.restore();
    }
  }
  function shade(inner,outer,color,end){
    const g=c.createRadialGradient(0,0,inner,0,0,outer);
    g.addColorStop(0,color);g.addColorStop(1,end);
    ring(outer,g);
  }
  function stones(r,h,n,palette,offset=0){
    const a=Math.PI/n;
    radial(n,()=>{
      const w=r*Math.tan(a), v=(r+h)*Math.tan(a);
      path([[-w,-r],[-v,-r-h],[v,-r-h],[w,-r]],'#111923');
      path([[2-w,-r-2],[2-v,-r-h+1],[v-1,-r-h+1],[w-1,-r-2]],pick(palette));
      path([[2-w,-r-2],[3-v,-r-h+2],[v-2,-r-h+2]],'#c5d8dc33',2);
      path([[1-w,-r-3],[w-1,-r-3]],'#070e19aa',4);
      for(let j=0;j<5;j++)rect((random()-.5)*w*1.6,-r-4-random()*(h-5),2+Math.floor(random()*5),2,'#0c111d33');
    },offset);
  }
  function shrub(x,y,size){
    for(let j=0;j<34;j++){
      let dx=(random()-random())*size,dy=(random()-random())*size;
      const s=Math.ceil(random()*size*.27)+2;
      rect(x+dx,y+dy,s,s,'#0c1c22');
      rect(x+dx,y+dy-2,s,s-1,pick(['#203937','#294639','#365442','#192f32','#416044']));
      if(random()<.38)rect(x+dx,y+dy-2,s-1,2,'#658056');
    }
  }
  ring(715,'#111c26');
  const dark=['#253040','#2f3947','#293543','#354050'];
  stones(642,32,80,dark);
  stones(679,28,84,dark,.15);
  radial(24,()=>{
    rect(-25,-710,50,70,'#0e1420');
    for(let i=0;i<3;i++){
      rect(-21,-665-i*25,42,22,pick(dark));
      rect(-21,-665-i*25,42,3,'#485361');
    }
  });
  for(let i=0;i<135;i++){
    const a=random()*TAU,r=665+random()*43;
    if(Math.min(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))>.14)
      shrub(Math.cos(a)*r,Math.sin(a)*r,10+random()*24);
  }
  shade(645,710,'#060b1822','#060b1866');
  c.globalCompositeOperation='destination-in';
  shade(674,715,'#000','#0000');
  c.globalCompositeOperation='source-over';
  ring(650,'#101923');
  ring(floorRadius+5,'#35434e');
  c.save();c.clip();
  // Broken flagstones with a low-contrast seam.
  c.save();c.scale(.7,.7);
  for(let y=-880;y<880;y+=35){
    for(let x=-880;x<880;){
      const w=36+Math.floor(random()*43);
      const cut=2+random()*5;
      c.save();c.translate(x,y);
      path([[1,cut],[cut,1],[w-4,1],[w,5],[w,31],[w-5,35],[4,35],[1,31]],
        pick(['#424f59','#44525c','#46545d','#414f5a','#485660']));
      path([[2,cut],[cut,2],[w-5,2]],'#b0ccc51c',1.5);
      for(let k=0;k<12;k++)rect(random()*w,random()*34,2+Math.floor(random()*7),2,pick(['#b3c9cd0c','#15233016']));
      if(random()<.17)path([[w-4,1],[w-16,8],[w-15,13],[w-24,19]],'#29384299',1.4);
      c.restore();x+=w;
    }
  }
  c.restore();
  for(let i=0;i<8300;i++){
    const x=random()*1210-605,y=random()*1210-605;
    rect(x,y,random()*3,random()*2,pick(['#192c3866','#abc0bb44']));
  }
  ring(569,'#88928b66',2);ring(562,'#252f3999',2);
  radial(72,()=>rect(-2,-569,4,6,'#a9a68588'));
  for(let i=0;i<270;i++){
    const a=random()*TAU,r=574+random()*45;
    if(Math.min(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))>.12)
      shrub(Math.cos(a)*r,Math.sin(a)*r,4+random()*18);
  }
  for(let i=0;i<270;i++){
    let a=random()*TAU,r=130+random()*464;
    for(let j=0;j<7;j++){
      let x=Math.cos(a)*r+random()*21,y=Math.sin(a)*r+random()*21;
      const s=Math.ceil(random()*4);
      rect(x,y+1,s+1,s,'#25323ca6');
      rect(x,y,s,s-1,pick(['#616d71','#768076','#3a4c4b']));
    }
  }
  shade(505,606,'#07132400','#07111fbd');
  c.restore();

  // Compass and runic inscription at spawn.
  c.save();c.scale(.74,.74);
  const gold='#c4b789a6';
  ring(134,'#24303c55');ring(134,gold,2);ring(129,gold,1);
  ring(105,gold,1.5);ring(100,gold,1);ring(54,gold,2);
  radial(8,i=>{
    const tip=i%2?85:109;
    path([[0,-tip],[-19,-45],[0,-55],[19,-45],[0,-tip]],gold,1.6);
    path([[0,-tip],[0,-55],[19,-45]],'#c4b78952');
    path([[0,-144],[-6,-132],[0,-120],[6,-132]],'#ddc892');
    path([[0,-137],[-2,-132],[0,-127],[2,-132]],'#454953');
  });
  radial(40,i=>{
    if(i%5===0)return;
    path([[-4,-112],[-4,-122],[4,-116],[0,-113]],gold,1.7);
    if(i%3)path([[4,-122],[4,-112]],gold,1.7);
    if(i%2)path([[-6,-116],[1,-122]],gold,1.6);
  });
  c.restore();
  const wall=['#606873','#505d6b','#566273','#65707b','#535e6d'];
  stones(600,12,96,dark);
  stones(612,26,96,wall,Math.PI/96);
  stones(639,9,96,dark);
  radial(48,i=>{
    if(i%12===0)return;
    c.translate(0,-325);c.scale(.74,.68);
    rect(-24,-465,48,42,'#111b28');
    rect(-22,-464,44,36,'#414d5b');
    rect(-22,-464,44,30,'#727a83');
    rect(-20,-462,40,3,'#919694');
    rect(-17,-455,34,15,'#606977');
    if(i%6!==0)return;
    path([[-18,-440],[18,-440],[18,-384],[0,-368],[-18,-384]],'#401c2a');
    path([[-15,-440],[15,-440],[15,-386],[0,-373],[-15,-386]],'#a72e42');
    rect(-18,-441,36,5,'#d19b58');
    path([[0,-427],[8,-408],[0,-389],[-8,-408],[0,-427]],'#ffc976',2);
    rect(-11,-409,22,2,'#ffc976');
  });
  for(const {angle} of arena.gates){
    c.save();c.rotate(angle);c.translate(0,400-floorRadius);
    rect(-68,-525,136,127,'#0b101b');
    for(let j=0;j<6;j++){
      rect(-55,-425-j*17,110,14,pick(dark));
      rect(-55,-413-j*17,110,3,'#47515b');
    }
    rect(-56,-519,112,120,'#06081299');
    rect(-56,-411,112,15,'#515562');
    for(let side of [-1,1]){
      const x=side*76;
      rect(x-24,-512,48,117,'#121722');
      for(let j=0;j<5;j++){
        rect(x-20,-510+j*22,40,19,pick(wall));
        rect(x-20,-510+j*22,40,3,'#8c8c88');
      }
      rect(x-26,-439,52,52,'#141924');
      rect(x-23,-438,46,46,'#817a72');
      rect(x-19,-434,38,38,'#514d50');
      c.save();c.translate(x,-414);
      ring(17,'#1a161e');ring(14,'#ab6940');ring(11,'#41232a');
      c.restore();
      const r=floorRadius+14;
      arena.fires.push([x*Math.cos(angle)+r*Math.sin(angle),x*Math.sin(angle)-r*Math.cos(angle)]);
    }
    c.restore();
  }
  return map;
}

export function drawPitShadow(c){
  c.save();
  c.beginPath();c.arc(0,0,floorRadius,0,TAU);c.clip();
  const shade=c.createRadialGradient(0,30,floorRadius-150,0,12,floorRadius+17);
  shade.addColorStop(0,'#07091500');
  shade.addColorStop(.58,'#07091538');
  shade.addColorStop(.85,'#04081399');
  shade.addColorStop(1,'#02050be6');
  c.fillStyle=shade;c.fill();
  c.restore();
}

export function drawGates(c,open,active){
  arena.gates.forEach(({angle},i)=>{
    c.save();c.rotate(angle);c.translate(0,-floorRadius);
    if(active!=null){
      const distance=Math.abs(i-active);
      const color=distance===0?'#ff4545':distance===2?'#7dff9a':'#ffd93d';
      glow(c,0,14,74,color+'65');
      c.beginPath();c.moveTo(-48,8);c.lineTo(0,25);c.lineTo(48,8);
      c.strokeStyle='#150f20';c.lineWidth=12;c.stroke();
      c.strokeStyle=color;c.lineWidth=7;c.stroke();
    }
    if(open?.[i]>0){c.restore();return}
    for(let x=-48;x<55;x+=12){
      c.fillStyle='#080d16';c.fillRect(x-4,-72,8,68);
      c.fillStyle='#545567';c.fillRect(x-2,-70,3,62);
      c.fillStyle='#191925';c.beginPath();c.moveTo(x-5,-12);
      c.lineTo(x+5,-12);c.lineTo(x,2);c.fill();
    }
    for(let y of [-58,-26]){
      c.fillStyle='#070e15';c.fillRect(-55,y,110,10);
      c.fillStyle='#4a4346';c.fillRect(-55,y,110,5);
      c.fillStyle='#af8860';
      for(let x=-48;x<=48;x+=24)c.fillRect(x-1,y+1,3,3);
    }
    c.restore();
  });
}

export function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function drawFires(c,t){
  arena.fires.forEach(([x,y],i)=>{
    c.save();c.translate(x,y);
    c.globalCompositeOperation='lighter';
    glow(c,0,0,87+6*Math.sin(6*t+i),'#fa6410a6');
    glow(c,0,0,34,'#fe5800cb');
    c.globalCompositeOperation='source-over';
    for(let k=0;k<21;k++){
      const p=(k*.37+t*1.45+i*.63)%1;
      const s=10-8*p;
      c.fillStyle=p<.38?'#ffdc52':p<.65?'#ff9127':'#f75718';
      c.fillRect(Math.round(Math.sin(k*19+i+t*5)*(8-p*4)-s/2),Math.round(4-30*p),s,s);
    }
    c.fillStyle='#fff7ae';c.fillRect(-5,-6,10,12);c.fillRect(-2,-12,5,9);
    c.restore();
  });
}
