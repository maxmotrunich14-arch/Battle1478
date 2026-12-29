import {bodyShape} from './hitbox.js';
import {skeletonDamage} from './catalog.js';

export function drawSkeletonStats(c,fighters,scale,options){
  c.save();
  c.lineWidth=1.5/scale;
  for(const u of fighters){
    const {halfWidth:w,halfHeight:h,offsetY}=bodyShape(u);
    if(options.has('boxes')){
      c.strokeStyle=u.line?'#6ccaff':'#60ffba';
      if(u.state==='walk'){
        c.beginPath();c.arc(u.x,u.y,u.radius,0,2*Math.PI);c.stroke();
      }else c.strokeRect(u.x-w,u.y+offsetY-h,2*w,2*h);
    }
    const text=[];
    if(options.has('health'))text.push(`HP ${+u.hp.toFixed(2)}/${+u.maxHp.toFixed(2)}`);
    if(options.has('morale'))text.push(`Страх ${u.fearMeter.value}/${u.fearMeter.threshold}`);
    if(options.has('velocity'))text.push(`Скор. ${Math.round(u.currentSpeed||0)}`);
    if(options.has('damage')){
      const {damage,maxDamage}=u.type;
      text.push(`Урон ${skeletonDamage(damage)}${maxDamage?`–${skeletonDamage(maxDamage)}`:''}`);
    }
    if(!text.length)continue;
    c.save();c.translate(u.x,u.y+offsetY-h-5);c.scale(1/scale,1/scale);
    c.textAlign='center';c.font='bold 11px monospace';
    const width=Math.max(...text.map(t=>c.measureText(t).width))+8;
    c.fillStyle='#080d18dc';c.fillRect(-width/2,-text.length*13-4,width,text.length*13+4);
    c.fillStyle=u.fearMeter.army?'#ffdb80':'#eaffff';
    text.forEach((s,i)=>c.fillText(s,0,(i-text.length+1)*13-4));
    c.restore();
  }
  c.restore();
}
