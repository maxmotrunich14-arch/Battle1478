const palettes=[
  {core:'#f3d8ff',light:'#ce8cff',mid:'#8c42df',dark:'#371064',glow:'#a94cff'},
  {core:'#fff0ff',light:'#d6a6ff',mid:'#a65bf2',dark:'#4a168a',glow:'#c078ff'},
  {core:'#e5c5ff',light:'#b776ef',mid:'#7736c5',dark:'#2b0d59',glow:'#8c3bdb'}
];

export function magicOrbAppearance(p,shot=0){
  if(!p?.arenaMode||p.branch!=='mage')return null;
  return {magic:true,orbStyle:Math.abs(shot)%palettes.length};
}

export function drawMagicBolt(c,projectile,now=0){
  const colors=palettes[projectile.orbStyle??0];
  const r=7+(projectile.charge||.6)*4;
  const pulse=1+.08*Math.sin(now*.018+(projectile.orbStyle||0));
  c.save();
  c.translate(projectile.x,projectile.y);
  c.rotate(projectile.angle);
  c.globalCompositeOperation='lighter';
  c.shadowColor=colors.glow;c.shadowBlur=20;
  c.fillStyle=colors.glow;c.globalAlpha=.24;
  c.beginPath();c.ellipse(-r*.7,0,r*2.1,r*1.22,0,0,Math.PI*2);c.fill();
  c.globalAlpha=.8;
  for(let i=3;i>=1;i--){
    c.fillStyle=i===1?colors.mid:colors.dark;
    c.beginPath();
    c.ellipse(-r*(.34+i*.28),Math.sin(now*.012+i)*r*.13,r*(.34+i*.14),r*(.24+i*.09),0,0,Math.PI*2);
    c.fill();
  }
  c.globalAlpha=1;c.shadowBlur=10;
  const gradient=c.createRadialGradient(-r*.25,-r*.35,1,0,0,r*pulse);
  gradient.addColorStop(0,colors.core);gradient.addColorStop(.36,colors.light);
  gradient.addColorStop(.75,colors.mid);gradient.addColorStop(1,colors.dark);
  c.fillStyle=gradient;
  c.beginPath();
  if((projectile.orbStyle||0)===1){
    c.moveTo(r*1.25,0);c.quadraticCurveTo(r*.55,-r*1.2,-r*.65,-r*.8);
    c.quadraticCurveTo(-r*1.2,0,-r*.6,r*.8);c.quadraticCurveTo(r*.75,r*.9,r*1.25,0);
  }else{
    c.ellipse(0,0,r*pulse,r*.78*pulse,0,0,Math.PI*2);
  }
  c.fill();
  c.globalAlpha=.72;c.fillStyle='#fff5ff';
  c.beginPath();c.ellipse(r*.28,-r*.22,r*.25,r*.14,-.35,0,Math.PI*2);c.fill();
  c.restore();
}

export function drawCastingOrb(c,charge,now=0){
  const q=Math.max(0,Math.min(1,charge));
  const r=5+q*8;
  const glow=c.createRadialGradient(0,0,1,0,0,r*2.2);
  glow.addColorStop(0,'#f5ddff');glow.addColorStop(.3,'#c376ff');glow.addColorStop(1,'#832aff00');
  c.save();c.translate(22,0);c.globalCompositeOperation='lighter';
  c.fillStyle=glow;c.beginPath();c.arc(0,0,r*2.2,0,Math.PI*2);c.fill();
  c.fillStyle='#b45df1';c.beginPath();c.arc(0,0,r*(.72+.05*Math.sin(now*.02)),0,Math.PI*2);c.fill();
  c.fillStyle='#fff0ff';c.beginPath();c.arc(-r*.24,-r*.28,Math.max(1,r*.18),0,Math.PI*2);c.fill();
  for(let i=0;i<3;i++){
    const a=now*.006+i*Math.PI*2/3;
    c.fillStyle='#e0b0ff';c.beginPath();c.arc(Math.cos(a)*(r+3),Math.sin(a)*(r+3),1.7,0,Math.PI*2);c.fill();
  }
  c.restore();
}
