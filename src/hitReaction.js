const clamp=t=>Math.max(0,Math.min(1,t));
const out=t=>1-(1-clamp(t))**3;

// All the recoil is relative to the feet. Neither the hitbox nor the camera moves.
export function drawReaction(c,p,now,draw){
  const h=p.reaction,age=h?Math.max(0,now-h.start):Infinity;
  const birth=p.reborn==null?Infinity:Math.max(0,now-p.reborn);
  if(!p.hp&&age>880)return;
  if(age>440&&birth>440&&p.hp)return draw(c,p);
  c.save();
  const dead=!p.hp;
  const dx=h?Math.cos(h.angle):0,dy=h?Math.sin(h.angle):0;
  const force=h?Math.min(1.3,.5+h.damage*.13):0;
  const kick=force*(out(age/52)-out((age-68)/165)-.13*Math.sin(Math.PI*clamp((age-165)/190)));
  const fall=dead?clamp((age-85)/295):0;
  const rise=out(birth/210);
  const alpha=dead?1-clamp((age-520)/350):rise;
  c.globalAlpha*=alpha;
  const pose=g=>{
    const squash=.13*kick+.28*(1-rise);
    g.translate(dx*(kick*9+fall*17),28+dy*kick*5-7*Math.sin(fall*Math.PI));
    g.rotate(dx*.18*kick+(dx<0?-1:1)*1.52*fall*fall);
    g.scale(1+squash,1-squash);
    g.translate(0,-28);
  };
  draw(c,p,pose,age<48);
  c.restore();
  if((dead&&age>350)||birth<430){
    const t=dead?clamp((age-350)/530):1-clamp(birth/430);
    c.save();
    c.globalAlpha=Math.sin(t*Math.PI);
    for(let i=0;i<19;i++){
      const x=p.x+(dead?Math.sign(dx)*34:0)+Math.sin(i*23)*(13+i*1.7)*(1+t*.55);
      const y=p.y+27-t*(26+(i*31)%74);
      c.fillStyle=(dead?['#ff6750','#ffc079','#ac273b']:['#77eee5','#fff1a6','#adefff'])[i%3];
      c.fillRect(Math.round(x),Math.round(y),2+i%3,3+i%4);
    }
    c.restore();
  }
  return pose;
}

export function drawHealth(c,p,now,local){
  const hit=p.reaction,age=hit?now-hit.start:Infinity;
  const width=64*p.hp/p.maxHp;
  c.fillStyle='#141722';c.fillRect(-34,3,68,9);
  if(age<520&&hit.before>p.hp){
    c.fillStyle='#ffdd94';
    c.fillRect(-32,5,width+64*(hit.before-p.hp)/p.maxHp*(1-out((age-140)/380)),5);
  }
  c.fillStyle=age<75?'#fff9d7':local?'#83bca1':'#c04d51';
  c.fillRect(-32,5,width,5);
  c.fillStyle='#ffebbf55';c.fillRect(-32,5,width,1);
  c.fillStyle='#14172280';
  for(let x=-16;x<32;x+=16)c.fillRect(x,5,1,5);
}

// Decorative frame only: screen pixels, no changes to combat state.
export function drawResourceFrame(c){
  c.save();
  c.beginPath();
  c.moveTo(-36,2);c.lineTo(-35,0);c.lineTo(-17,-2);
  c.lineTo(0,-3);c.lineTo(17,-2);c.lineTo(35,0);
  c.lineTo(36,2);c.lineTo(36,12);c.lineTo(30,14);
  c.lineTo(28,23);c.lineTo(-28,23);c.lineTo(-30,14);
  c.lineTo(-36,12);c.closePath();
  c.fillStyle='#814619';c.fill();
  c.strokeStyle='#100f0b';c.lineWidth=2;c.lineJoin='miter';c.stroke();
  c.beginPath();c.moveTo(-29,0);c.lineTo(0,-2);c.lineTo(29,0);
  c.strokeStyle='#c58a43';c.lineWidth=1;c.stroke();
  c.restore();
}

// Decoration follows the actual resource fill without changing its value.
export function drawTrainingResources(c,p={mana:100,energy:100}){
  c.save();
  for(const [y,color,value] of [
    [12,'#08a8d2',p.mana],
    [17,'#20b44a',p.energy]
  ]){
    c.fillStyle='#10150d';c.fillRect(-27,y,54,6);
    c.fillStyle=color;c.fillRect(-26,y+1,52*Math.max(0,Math.min(1,(value??100)/100)),4);
  }
  c.fillStyle='#10150d';
  for(let x=-20;x<26;x+=13)c.fillRect(x,13,1,4);
  c.fillRect(-26,14.5,52,1);
  c.save();
  c.beginPath();c.rect(-26,18,52,4);c.clip();
  c.beginPath();
  for(let x=-31;x<30;x+=7){c.moveTo(x,22);c.lineTo(x+5,18)}
  c.strokeStyle='#172916';c.lineWidth=1;c.stroke();
  c.restore();
  c.restore();
}

// Small hand-pixelled numerals stay legible on both light and dark arena tiles.
const digits=['75557','26227','71747','71717','55711','74717','74757','71122','75757','75717'];
export function drawDamage(c,p,now,scale){
  const h=p.reaction;
  if(!h)return;
  const age=Math.max(0,now-h.start);
  if(age>=950)return;
  const t=age/950;
  const side=Math.cos(h.angle)<0?-1:1;
  const pop=1+.38*Math.sin(Math.PI*clamp(age/185));
  const size=(h.lethal?5:h.damage>=5?4:3)*pop;
  const label=String(h.damage);
  c.save();
  c.translate(h.footX,h.footY-86);
  c.scale(1/scale,1/scale);
  c.translate(side*(53+16*out(t*2)),-24-34*out(t*2.6)+13*t*t);
  c.globalAlpha=1-clamp((t-.65)/.35);
  c.scale(size,size);
  c.translate(-label.length*2,-2);
  for(const pad of [.46,0]){
    for(let i=0;i<label.length;i++){
      const glyph=digits[label[i]];
      for(let y=0;y<5;y++){
        c.fillStyle=pad?'#260f20':age<110?'#fffbea':h.lethal?
          (y<2?'#ffea93':'#ff6941'):(y<3?'#fff4c4':'#ffb75e');
        for(let x=0;x<3;x++)if(Number(glyph[y])&(4>>x))
          c.fillRect(i*4+x-pad,y-pad,1+pad*2,1+pad*2);
      }
    }
  }
  c.restore();
}
