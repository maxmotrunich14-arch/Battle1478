import {stall} from './stall.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=x=>x*x*(3-2*x);

export function createMarketFocus(hero){
  let progress=0;
  function update(dt,active){
    const distance=Math.hypot(hero.x-stall.x,hero.y-stall.y);
    const target=active?smooth(clamp((425-distance)/190,0,1)):0;
    // Real time keeps camera motion consistent at both game speeds.
    progress=mix(progress,target,1-Math.exp(-dt*4));
    if(Math.abs(progress-target)<.001)progress=target;
  }
  function view(camera,base,width,height){
    const k=smooth(progress);
    const close=Math.min(width/660,height/590,1.75);
    const scale=mix(base,close,k);
    // Keep the whole hero (including the winter hat) clear of screen edges and the HUD.
    const roomX=Math.max(0,width/(2*scale)-52);
    const roomY=Math.max(0,height/(2*scale)-90-96/scale);
    return {
      scale,amount:k,
      x:mix(camera.x,clamp(stall.x+56,hero.x-roomX,hero.x+roomX),k),
      y:mix(camera.y,clamp(stall.y-4,hero.y-roomY,hero.y+roomY),k)
    };
  }
  return {update,view,reset(){progress=0}};
}

// Paint over the arena only; the merchant, goods and player retain their colors.
export function drawMarketLight(c,amount,time,focus,scale,width,height){
  if(!amount)return;
  c.save();
  c.globalAlpha=amount;
  const shade=c.createRadialGradient(stall.x,stall.y-38,55,stall.x,stall.y-38,410);
  shade.addColorStop(0,'#20142744');
  shade.addColorStop(.48,'#100e20a8');
  shade.addColorStop(1,'#040715e8');
  c.fillStyle=shade;
  c.fillRect(focus.x-width/(2*scale)-1,focus.y-height/(2*scale)-1,width/scale+2,height/scale+2);
  c.translate(stall.x,stall.y);
  c.globalCompositeOperation='lighter';
  function light(x,y,rx,ry,center){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const glow=c.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,center);glow.addColorStop(1,'#ff8c2800');
    c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
  }
  light(0,54,300,140,'#ffa7473d');
  light(0,-122,305,185,'#ffa14e38');
  for(const side of [-1,1]){
    const pulse=Math.sin(time*2.3+side)*6;
    light(side*192,-86,128+pulse,140+pulse,'#ff942246');
    light(side*198,50,100,42,'#ffb14921');
  }
  // Stagger the embers so that the light drifts instead of blinking in unison.
  for(let i=0;i<42;i++){
    const age=(i*.618+time*(.075+.012*(i%6)))%1;
    const x=(i%2?1:-1)*(164+(i*71)%154+14*Math.sin(time*.9+i));
    const y=110-age*(260+i%5*28);
    const size=1.2+i%3*.55;
    c.globalAlpha=amount*Math.sin(age*Math.PI)**2*(.58+.31*Math.sin(time*3+i));
    c.fillStyle='#ffd38a';c.fillRect(x,y,size,size);
    if(i%6===0){
      c.fillRect(x-3,y,8,1);c.fillRect(x,y-3,1,8);
    }
  }
  c.restore();
}
