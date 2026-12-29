export function drawAura(c,item,p){
  const extent=Math.sin(Math.PI*Math.pow(p,.68));
  const radius=item.reach*(.25+.75*extent);
  c.globalAlpha=1-p*p;
  c.strokeStyle=item.color;c.lineWidth=7;c.fillStyle='#9259ef32';
  c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();c.stroke();
  c.setLineDash([7,17]);c.beginPath();c.arc(0,0,radius*.88,0,Math.PI*2);c.stroke();
}
