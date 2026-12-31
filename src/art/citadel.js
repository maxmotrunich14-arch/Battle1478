// All static decoration is painted once into the existing arena texture.
// Coordinates here are half world units (the same space as buildArena).
const tau=2*Math.PI;
export function visualOptions(query){
  const off=new Set((new URLSearchParams(query).get('off')||'').split(','));
  return Object.fromEntries(['floor','inlay','garden','shadows','ui'].map(k=>[k,!off.has('all')&&!off.has(k)]));
}

export function decorateArena(map,options){
  const c=map.getContext('2d');
  c.save();
  c.setTransform(map.width/1800,0,0,map.height/1800,map.width/2,map.height/2);
  let seed=1879;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  function box(x,y,w,h,col){
    c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function circle(r,col,w=0){
    c.beginPath();c.arc(0,0,r,0,tau);
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
    else{c.fillStyle=col;c.fill()}
  }
  function shape(points,col){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=col;c.fill();
  }
  function around(n,paint,offset=0){
    for(let i=0;i<n;i++){
      c.save();c.rotate(tau*i/n+offset);paint(i);c.restore();
    }
  }
  function pool(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function diamond(y,w,h,col){
    shape([[0,y-h],[w,y],[0,y+h],[-w,y]],col);
  }
  if(options.garden){
    // Beyond the parapet: a ravine with stepped rock faces and fir crowns.
    c.save();
    c.globalCompositeOperation='destination-over';
    for(let i=0;i<1450;i++){
      const a=rnd()*tau,r=680+rnd()*224;
      const x=r*Math.cos(a),y=r*Math.sin(a),s=2+Math.floor(rnd()*4);
      for(let j=0;j<4;j++){
        box(x-j*s,y+j*2*s,s*(1+j*2),s,j<2?'#283e43':'#192e36');
        box(x-j*s,y+j*2*s+s,s*(1+j*2),s*2,'#10212c');
      }
    }
    circle(970,'#14242f');
    c.restore();
    const fog=c.createRadialGradient(0,0,670,0,0,890);
    fog.addColorStop(0,'#090d1600');fog.addColorStop(.32,'#090d1655');fog.addColorStop(1,'#090d16');
    circle(1300,fog);
  }
  if(options.floor){
    c.save();circle(599,'#15243554');c.clip();
    // Cool limestone in the centre, deeper blue slate in the outer walk.
    pool(-55,-75,485,'#77988d32');
    circle(495,'#0c1a2a39',134);
    for(let i=0;i<180;i++){
      const x=rnd()*1200-600,y=rnd()*1200-600;
      pool(x,y,25+rnd()*78,i%3?'#10193111':'#7b958716');
    }
    around(4,()=>{
      // Worn wine-red processional paving between gate and arch.
      shape([[-49,-600],[49,-600],[37,-424],[-37,-424]],'#69253191');
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        shape([[46,-600],[48,-600],[36,-424],[34,-424]],'#bd925ba8');
        shape([[40,-600],[41,-600],[29,-424],[28,-424]],'#bd925b80');
        c.restore();
      }
      for(const y of [-458,-505,-552]){
        diamond(y,13,19,'#ca975e85');diamond(y,10,15,'#452730');
        diamond(y,4,7,'#d6b68294');
      }
    });
    c.restore();
  }
  if(options.inlay){
    const brass='#c29b6399',cut='#111c26ac';
    for(const r of [97,105,382,391,453,548]){
      circle(r,cut,3);circle(r-.6,brass,1);
    }
    around(96,i=>{
      box(-1,-391,2,i%4?4:9,brass);
      if(i%4)return;
      diamond(-386,6,7,cut);diamond(-386,4,5,brass);
      diamond(-386,2,3,'#34404a');
    });
    // Compass rose framing the original animated reliquary.
    around(8,i=>{
      const tip=i%2?126:161;
      shape([[-14,-92],[0,-tip],[14,-92],[0,-80]],cut);
      shape([[-11,-93],[0,5-tip],[0,-84]],'#aa9167ad');
      shape([[11,-93],[0,5-tip],[0,-84]],'#6d624eaa');
      diamond(-100,5,10,'#24323c');
      diamond(-100,2,5,'#dbb77a');
      c.rotate(tau/16);
      diamond(-91,8,12,cut);diamond(-91,5,9,brass);
      diamond(-91,3,6,'#652c37');
    });
    circle(69,cut,2);circle(65,brass,1);
    around(4,()=>{
      // Broken guide lines and a small brass spearhead at each entrance.
      for(let y=190;y<370;y+=18)box(-1,-y,2,8,'#c6aa763f');
      diamond(-300,11,20,cut);diamond(-300,8,16,brass);diamond(-300,5,11,'#28353e');
      for(const s of [-1,1])box(s*15-3,-301,6,2,brass);
    });
  }
  if(options.shadows){
    c.save();
    c.translate(6,10);
    for(const [r,w,color] of [[420,46,'#050f1c21'],[420,35,'#050f1c39'],[420,27,'#050f1c65']]){
      c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';
      around(4,()=>{c.beginPath();c.arc(0,0,r,.12,tau/4-.12);c.stroke()});
    }
    c.restore();
    pool(4,8,34,'#030911b0');
    around(4,()=>{
      for(const x of [-76,76])pool(x,-592,92,'#f38b333b');
    });
  }
  if(options.garden){
    seed=5127;
    function foliage(x,y,s){
      box(x-s,y-s*.4,s*2,s,'#0b1823a3');
      for(let j=0;j<16;j++){
        const u=x+(rnd()-.5)*s*2,v=y+(rnd()-.5)*s;
        const h=2+Math.floor(rnd()*4);
        box(u,v,4,h,'#182d30');
        box(u,v-2,3,h,j%3?'#325244':'#495f42');
        if(j%3===0)box(u,v-2,2,1,'#92a16d');
      }
    }
    around(4,()=>{
      for(let j=0;j<62;j++){
        const a=.17+rnd()*1.23,r=(j%2?440:577)+rnd()*11;
        foliage(r*Math.cos(a),r*Math.sin(a),3+rnd()*8);
      }
      for(const side of [-1,1]){
        c.save();c.rotate(side*.18);
        // Gilded shield and a forked pennant hanging from the parapet.
        shape([[-15,-610],[15,-610],[15,-555],[0,-565],[-15,-555]],'#111825');
        shape([[-13,-611],[13,-611],[13,-560],[0,-569],[-13,-560]],'#842e40');
        box(-11,-606,3,41,'#af4751');box(7,-606,4,39,'#5b2030');
        diamond(-589,8,15,'#daa861');diamond(-589,5,11,'#662237');
        box(-1,-595,2,12,'#f0cb8c');
        box(-17,-612,34,5,'#352329');box(-16,-612,32,2,'#d3a15b');
        c.restore();
      }
    });
  }
  c.restore();
}

export function drawFootShadow(c,p){
  c.save();c.translate(p.x,p.y+32);
  for(const [x,y,w,h,color] of [[9,5,31,10,'#060d194d'],[4,2,24,7,'#030b185c'],[0,0,17,4,'#0407136b']]){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,.12,0,tau);c.fill();
  }
  c.restore();
}

const markerColors={
  player:{glow:'#f5cf64',edge:'#ffe7a0',core:'#c98b2d'},
  ally:{glow:'#55d89a',edge:'#a5ffca',core:'#278a63'},
  enemy:{glow:'#ef5962',edge:'#ffabb0',core:'#a82e42'}
};
export function teamMarkerColor(kind){
  return markerColors[kind]??markerColors.enemy;
}
export function drawTeamMarker(c,p,kind,time=0){
  const color=teamMarkerColor(kind),pulse=.96+.04*Math.sin(time*2.4);
  c.save();
  c.translate(p.x,p.y+38);
  c.globalAlpha*=.96;
  const glow=c.createRadialGradient(0,0,2,0,0,58*pulse);
  glow.addColorStop(0,color.glow+'88');
  glow.addColorStop(.55,color.glow+'42');
  glow.addColorStop(1,color.glow+'00');
  c.fillStyle=glow;c.beginPath();c.ellipse(0,0,58*pulse,30*pulse,0,0,tau);c.fill();
  c.globalAlpha*=.95;
  c.strokeStyle=color.edge;c.lineWidth=3;
  c.beginPath();c.ellipse(0,0,35*pulse,15*pulse,0,0,tau);c.stroke();
  c.globalAlpha*=.8;
  c.strokeStyle=color.core;c.lineWidth=2;
  c.setLineDash([7,5]);c.lineDashOffset=-time*5;
  c.beginPath();c.ellipse(0,0,27*pulse,12*pulse,0,0,tau);c.stroke();
  c.setLineDash([]);
  c.globalAlpha*=.55;
  c.fillStyle=color.core;c.beginPath();c.ellipse(0,0,19*pulse,7*pulse,0,0,tau);c.fill();
  c.restore();
}
