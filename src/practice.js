import { TAU } from './arena.js';
import { makeSprite, player } from './player.js';
import { playerHitbox } from './units/hitbox.js';
import { sfx } from './audio.js';

const straw=makeSprite([
  '       yy  y  y       ',
  '        yyyhyy        ',
  '       ########       ',
  '      #yhhyhyyo#      ',
  '      #hyyyyyyo#      ',
  '      #yo#yy#oo#      ',
  '      #yyyoyyoo#      ',
  '       #yoyooo#       ',
  '      ##rrrrrr##      ',
  '  ####yhddddddyo####  ',
  'y#bbyyhyhrrrrhyoyybb#y',
  'h#wwyoyyrhhhhrroyoww#h',
  'y#bbyoyrhrrrrhroyobb#y',
  '  ####yrhrhhrhro####  ',
  '     #orhrrrrhro#     ',
  '     #oyrhhhhrro#     ',
  '      #oyrrrroo#      ',
  '      #bbbbbbbb#      ',
  '      #yoyyoyoo#      ',
  '     yy##wwbb##y      ',
  '        #wwbb#        ',
  '        #wwbb#        ',
  '      ###wwbb###      ',
  '    ##wwwwwwbbbb##    ',
  '    ##############    '
],{'#':'#1a1220',y:'#ecad42',h:'#fff0af',o:'#b96a2a',r:'#d33739',d:'#892330',b:'#623126',w:'#ab6031'});

export const dummy={
  x:114,y:0,radius:70,hp:Infinity,hits:0,damage:0,effects:[],
  reset(){
    this.hits=this.damage=0;
    this.effects.length=0;
    this.showStats();
  },
  showStats(){
    document.querySelector('#hits').textContent=this.hits;
    document.querySelector('#damage').textContent=this.damage;
  },
  hit(amount,angle){
    this.hits++;
    this.damage+=amount;
    this.effects.push({amount,angle,age:0,sign:this.hits%2?1:-1});
    sfx.dummyHit(this.x,this.y,player);
    this.showStats();
  },
  update(dt){
    for(const effect of this.effects)effect.age+=dt;
    while(this.effects[0]?.age>=.85)this.effects.shift();
    const dx=player.x-this.x,dy=player.y-this.y;
    const distance=Math.hypot(dx,dy);
    const halfWidth=playerHitbox.halfWidth+this.radius+14;
    const halfHeight=playerHitbox.halfHeight+this.radius+14;
    const nearestX=Math.max(this.x-halfWidth,Math.min(player.x,this.x+halfWidth));
    const nearestY=Math.max(this.y-halfHeight,Math.min(player.y,this.y+halfHeight));
    if((player.x-nearestX)**2+(player.y-nearestY)**2<1){
      const angle=Math.atan2(dy,dx);
      const gap=Math.hypot(halfWidth*Math.cos(angle),halfHeight*Math.sin(angle));
      player.x=this.x+gap*Math.cos(angle);
      player.y=this.y+gap*Math.sin(angle);
    }
  },
  draw(c){
    c.save();
    c.translate(this.x,this.y);
    c.fillStyle='#060e1b88';c.beginPath();c.ellipse(0,56,46,11,0,0,TAU);c.fill();
    const last=this.effects.at(-1);
    if(last&&last.age<.25){
      const kick=Math.sin(last.age*32)*(1-last.age/.25);
      c.translate(0,55);
      c.rotate(.18*kick*Math.cos(last.angle));
      c.translate(0,-55+kick*10*Math.sin(last.angle));
    }
    c.imageSmoothingEnabled=false;
    c.drawImage(straw,-55,-65,110,125);
    c.restore();
  },
  drawFeedback(c,scale){
    c.save();
    c.translate(this.x,this.y);
    c.textAlign='center';
    c.font=`bold ${Math.max(24,19/scale)}px monospace`;
    c.lineWidth=4/scale;
    c.strokeStyle='#24131b';
    for(const {amount,angle,age,sign} of this.effects){
      c.globalAlpha=Math.min(1,(.85-age)*4);
      c.fillStyle='#ffdc7d';
      if(age<.22){
        for(let i=0;i<8;i++){
          const a=i*TAU/8+angle,r=18+age*180;
          c.fillRect(Math.cos(a)*r-Math.cos(angle)*30,Math.sin(a)*r-Math.sin(angle)*30,6,6);
        }
      }
      const x=sign*age*30,y=-75-age*90;
      c.strokeText(amount,x,y);c.fillText(amount,x,y);
    }
    c.restore();
  }
};
document.querySelector('#clear').onclick=()=>dummy.reset();
