// Optional overrides use the same specialty keys as the stall signs.
export const portalColors={default:'#ffdf99'};
export const arrivalSeconds=1.65;
const tau=Math.PI*2;
function ease(t){
  t=Math.min(1,Math.max(0,t));
  return t*t*(3-2*t);
}

export function arrivalFrame(age){
  const t=age/arrivalSeconds;
  return {
    portal:ease(t/.29)*(1-ease((t-.64)/.36)),
    emerge:ease((t-.2)/.65),
    goods:ease((t-.78)/.22)
  };
}

export function drawPortal(c,visit,age,amount){
  if(!amount)return;
  const color=portalColors[visit.specialty]??portalColors.default;
  c.save();
  c.translate(0,-78);
  c.globalAlpha*=amount;
  c.scale(.15+.85*amount,.7+.3*amount);
  c.save();
  c.scale(1,.69);
  const glow=c.createRadialGradient(0,0,0,0,0,432);
  for(const [at,tint] of [[0,'#fffff5'],[.48,'#fffce9'],[.68,color+'cc'],[.74,'#fffef0'],[.78,color+'91'],[1,color+'00']])
    glow.addColorStop(at,tint);
  c.fillStyle=glow;c.fillRect(-435,-435,870,870);
  for(const side of [-1,1]){
    c.save();c.rotate(side*age*.85);
    c.strokeStyle=side>0?'#fffef3':color;
    c.lineWidth=side>0?4:2;
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      c.beginPath();c.arc(0,0,325+side*13,a,a+.61);c.stroke();
      c.save();c.rotate(a+.7);c.translate(325+side*13,0);c.rotate(Math.PI/4);
      c.strokeRect(-6,-6,12,12);c.restore();
    }
    c.restore();
  }
  c.restore();
  for(let i=0;i<52;i++){
    const a=i*2.4+age*.4,r=305+50*Math.sin(i*3+age*2);
    const x=r*Math.cos(a),y=r*.69*Math.sin(a)-age*26;
    const size=2+2*Math.sin(i+age*6);
    c.fillStyle=i%2?color:'#fff';
    c.fillRect(x-size,y-1,2*size,2);c.fillRect(x-1,y-size,2,2*size);
  }
  c.restore();
}
