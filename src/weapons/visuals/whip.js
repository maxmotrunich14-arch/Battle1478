export function drawWhip(c,item,p){
  if(p==null){
    c.strokeStyle='#ea6235';c.lineWidth=5;c.beginPath();
    c.moveTo(29,8);c.bezierCurveTo(95,-55,66,70,41,28);c.stroke();
    c.fillStyle='#fbc36f';c.fillRect(23,5,21,7);
    return;
  }
  const extent=Math.sin(Math.PI*Math.pow(p,.68));
  const reach=item.reach*(.25+.75*extent);
  c.save();c.globalAlpha=1-p*p;
  const half=item.attack.halfAngle??Math.PI/2;
  c.beginPath();c.moveTo(0,0);c.arc(0,0,reach,-half,half);c.closePath();
  c.fillStyle='#ff4c2336';c.fill();
  c.beginPath();c.arc(0,0,reach,-half,half);c.strokeStyle='#e63627';c.lineWidth=17;c.stroke();
  c.strokeStyle='#ffda74';c.lineWidth=6;c.stroke();
  const angle=-half+2*half*Math.min(1,p*1.5);
  c.rotate(angle);c.beginPath();c.moveTo(36,0);
  c.bezierCurveTo(70,60,reach*.6,-90,reach,0);c.stroke();
  c.restore();
  c.rotate(angle);c.fillStyle='#fbc36f';c.fillRect(23,-4,30,8);
}
