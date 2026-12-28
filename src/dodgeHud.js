import {TAU} from './arena.js';
import {dodgeCharge,getDodge} from './mobility.js';

// Screen-space layout above a hero. The dodge medallion always comes first,
// followed by a divider and three slots reserved for future dodge abilities.
export const dodgeHudLayout={
  dodgeX:-35,dodgeRadius:12.5,
  dividerX:-17,
  abilityX:[-4,17,38],abilityRadius:8,
  countdownY:25
};

// 16x16 pixel glyph: a hooded dash with a fading trail behind it. New dodge
// mechanics can add their own glyph in this module without touching the HUD.
const dashGlyph=[
  '................',
  '.........#####..',
  '........#wwwww#.',
  '........#w###w#.',
  '........#wwwww#.',
  '.........#ttt#..',
  '........#ttttt#.',
  '...ddd..#ttttt#.',
  '........#ttttt#.',
  'dddddd..#ttttt#.',
  'dddddd..#ttttt#.',
  '........#ttttt#.',
  '..dddd..#ttttt#.',
  '..dddd..#ttttt#.',
  '.........#ttt#..',
  '..........###...'
];
const glyphColors={'#':'#06141a',w:'#ecfff9',t:'#73efd8',d:'#36b8ae'};
const glyphs={dash:dashGlyph};

export function drawDodgeGlyph(c,id,x,y,size){
  const glyph=glyphs[id]??dashGlyph;
  const cell=size/16;
  for(let row=0;row<16;row++){
    for(let col=0;col<16;col++){
      const fill=glyphColors[glyph[row][col]];
      if(!fill)continue;
      c.fillStyle=fill;
      c.fillRect(x+(col-8)*cell,y+(row-8)*cell,cell+.02,cell+.02);
    }
  }
}

function drawAbilitySlot(c,x,radius){
  c.save();
  c.fillStyle='#07121dcc';
  c.strokeStyle='#e5dcc27a';c.lineWidth=1.5;
  c.beginPath();c.arc(x,0,radius,0,TAU);c.fill();c.stroke();
  c.strokeStyle='#ffffff24';c.lineWidth=1;
  c.beginPath();c.arc(x,0,radius-3,0,TAU);c.stroke();
  c.restore();
}

export function drawDodgeHud(c,{cooldown=0,bonus=0,type='dash',active=false,showDodge=true,now=0}){
  const look=getDodge(type);
  const charge=dodgeCharge(cooldown,bonus);
  const ready=charge>=1;
  if(showDodge){
    const x=dodgeHudLayout.dodgeX,r=dodgeHudLayout.dodgeRadius;
    c.save();
    c.translate(x,0);
    if(ready){
      const pulse=.5+.5*Math.sin(now/210);
      c.save();
      c.globalAlpha=.15+.09*pulse;
      c.fillStyle=look.glow;
      c.beginPath();c.arc(0,0,r+5+pulse,0,Math.PI*2);c.fill();
      c.restore();
    }
    c.fillStyle='#040a12b8';
    c.beginPath();c.arc(0,1.5,r+1.6,0,Math.PI*2);c.fill();
    const glass=c.createLinearGradient(0,-r,0,r);
    glass.addColorStop(0,'#27484ef5');
    glass.addColorStop(.55,'#102630f2');
    glass.addColorStop(1,'#07131df2');
    c.fillStyle=glass;
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
    c.strokeStyle='#d2fff52b';c.lineWidth=1;
    c.beginPath();c.arc(0,0,r-2.2,-Math.PI*.86,-Math.PI*.26);c.stroke();
    c.save();
    c.globalAlpha=active||ready?1:.34;
    drawDodgeGlyph(c,look.icon,0,-.5,19.5);
    c.restore();
    const ring=r-1.2;
    c.lineWidth=2.8;c.strokeStyle='#061017e6';
    c.beginPath();c.arc(0,0,ring,0,Math.PI*2);c.stroke();
    c.lineWidth=1.9;c.strokeStyle=ready?look.color:'#91a8ae5c';
    c.beginPath();c.arc(0,0,ring,0,Math.PI*2);c.stroke();
    if(!ready&&charge>0){
      c.strokeStyle=look.color;c.lineWidth=2.3;c.lineCap='round';
      c.beginPath();c.arc(0,0,ring,-Math.PI/2,-Math.PI/2+Math.PI*2*charge);c.stroke();
    }
    if(!ready){
      const label=Math.max(.1,cooldown).toFixed(1).replace('.',',');
      c.font='700 10px ui-monospace,Consolas,monospace';
      c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
      c.strokeStyle='#06121a';c.lineWidth=3.2;
      c.strokeText(label,0,dodgeHudLayout.countdownY);
      c.fillStyle='#e3fff8';c.fillText(label,0,dodgeHudLayout.countdownY);
    }
    c.restore();
    c.save();
    const dx=dodgeHudLayout.dividerX;
    const line=c.createLinearGradient(dx,-11,dx,11);
    line.addColorStop(0,'#eed8a100');
    line.addColorStop(.5,'#f0dca8a6');
    line.addColorStop(1,'#eed8a100');
    c.strokeStyle=line;c.lineWidth=1.2;
    c.beginPath();c.moveTo(dx,-11);c.lineTo(dx,11);c.stroke();
    c.translate(dx,0);c.rotate(Math.PI/4);
    c.fillStyle='#f4dfa8';c.strokeStyle='#0b141c';c.lineWidth=1.2;
    c.fillRect(-2.4,-2.4,4.8,4.8);c.strokeRect(-2.4,-2.4,4.8,4.8);
    c.restore();
  }
  const slots=showDodge?dodgeHudLayout.abilityX:[-21,0,21];
  for(const x of slots)drawAbilitySlot(c,x,dodgeHudLayout.abilityRadius);
}
