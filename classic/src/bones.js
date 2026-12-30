import { arena, TAU } from './arena.js';
import { makeSprite } from './player.js';

const ink={'#':'#211928',w:'#fff4ca',b:'#d6c49f',s:'#968375'};
const skull=makeSprite([
  '   #####   ',
  '  #ww#ww#  ',
  ' #ww#wwwb# ',
  '#bwww#wwwb#',
  '#sbbwwwwbb#',
  '#s###bb####',
  ' ####bb### ',
  ' #sbw##wb# ',
  '  #sbbbb#  ',
  '   #b#b#   ',
  '    ###    '
],ink);
const bone=makeSprite([
  ' ##       ## ',
  '#ww#######ww#',
  '#bwwwwwwwwbb#',
  ' #bbbbbbbb#  ',
  '#bs#######sb#',
  ' ##       ## '
],ink);
const rib=makeSprite([
  '  #####  ',
  ' #wwwwb# ',
  '#wb###sb#',
  '#b#   #s#',
  ' #     # '
],ink);
const chip=makeSprite([' ## ','#wb#','#bs#',' ## '],ink);
const boneFragments=[bone,rib,chip];
export {boneFragments,skull};
const rand=(a,b)=>a+Math.random()*(b-a);

function paint(c,p,t){
  const height=(1-t)*p.start+4*t*(1-t)*p.arc;
  c.save();
  c.translate(p.x+p.dx*t,p.y+p.dy*t-height);
  c.rotate(p.angle+(t-1)*p.spin);
  c.scale(p.size,p.size);
  c.drawImage(p.sprite,-p.sprite.width/2,-p.sprite.height/2);
  c.restore();
}

function paintSettled(c,p){
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  c.scale(p.size*(p.flight?.scale??1),p.size*(p.flight?.scale??1));
  c.drawImage(p.sprite,-p.sprite.width/2,-p.sprite.height/2);
  c.restore();
}

export function createBones({quickPickup=false}={}){
  const flying=[],settled=[];
  let ground;
  function makeGround(){
    if(ground)return;
    const layer=document.createElement('canvas');
    layer.width=layer.height=arena.radius*2;
    ground=layer.getContext('2d');
    ground.translate(arena.radius,arena.radius);
    ground.imageSmoothingEnabled=false;
  }
  function rebuildGround(){
    if(!ground)return;
    ground.clearRect(-arena.radius,-arena.radius,arena.radius*2,arena.radius*2);
    for(const p of settled)if(!p.flight)paintSettled(ground,p);
  }
  function settle(p){
    makeGround();
    const landed={x:p.x+p.dx,y:p.y+p.dy,sprite:p.sprite,size:p.size,
      angle:p.angle,phase:rand(0,TAU)};
    settled.push(landed);
    paintSettled(ground,landed);
  }
  function launch(x,y,sprite,size,dir,distance,permanent){
    const head=sprite===skull;
    const end={x:x+Math.cos(dir)*distance,y:y+20+Math.sin(dir)*distance*.65,radius:18};
    arena.confine(end);
    flying.push({x,y:y+20,dx:end.x-x,dy:end.y-y-20,sprite,size,permanent,
      age:0,life:head ? .58 : rand(.29,.5),start:head?46:rand(16,37),
      arc:rand(18,52),angle:head?rand(-.65,.65):rand(0,TAU),spin:rand(-7,7)});
  }
  return {
    scatter(x,y,dir){
      const count=4+Math.floor(Math.random()*4);
      for(let i=0;i<count;i++){
        launch(x,y,boneFragments[i%3],rand(1.7,2.7),dir+rand(-.95,.95),rand(48,132),false);
      }
    },
    collapse(x,y){
      const count=8+Math.floor(Math.random()*5),angle=rand(0,TAU);
      for(let i=0;i<count;i++){
        launch(x,y,boneFragments[i%3],rand(1.9,2.9),angle+TAU*i/count+rand(-.3,.3),rand(18,68),true);
      }
      launch(x,y,skull,3.2,angle,rand(0,16),true);
    },
    dispense(x,y,count){
      for(let i=0;i<count;i++){
        launch(x,y,boneFragments[i%2],rand(2,3),rand(.15,Math.PI-.15),rand(65,165),true);
        flying.at(-1).start=92;
      }
    },
    update(dt,hero,collect){
      for(let i=flying.length-1;i>=0;i--){
        const p=flying[i];
        p.age+=dt;
        if(p.age<p.life)continue;
        if(p.permanent)settle(p);
        flying.splice(i,1);
      }
      if(collect===false)return;
      let rebuild=false;
      for(let i=settled.length-1;i>=0;i--){
        const p=settled[i];
        if(!p.flight){
          const distance=Math.hypot(hero.x-p.x,hero.y+18-p.y);
          // Training has no market and retains proximity cleanup.
          if(!hero.hp||(!collect&&distance>70))continue;
        const duration=collect&&!quickPickup ? .85+Math.min(1.2,distance/1800)+Math.random()*.45 : .28+Math.random()*.1;
          p.flight={x:p.x,y:p.y,age:0,duration,scale:1};
          rebuild=true;
        }
        const f=p.flight;f.age+=dt;
        const t=Math.min(1,f.age/f.duration),ease=t*t*(3-2*t);
        p.x=f.x+(hero.x-f.x)*ease;
        p.y=f.y+(hero.y+8-f.y)*ease-Math.sin(t*Math.PI)*42;
        f.scale=1-t*.42;
        if(t>=1)settled.splice(i,1);
      }
      if(rebuild)rebuildGround();
    },
    drawGround(c){
      if(ground)c.drawImage(ground.canvas,-arena.radius,-arena.radius);
      for(const p of settled)if(p.flight){
        const shimmer=.55+.35*Math.sin((p.flight.age+p.phase)*34);
        c.globalAlpha=shimmer;c.fillStyle='#fff0c4';
        c.fillRect(p.x-2,p.y-2,4,4);c.globalAlpha=1;
        paintSettled(c,p);
      }
    },
    drawFlying(c){
      c.save();
      c.imageSmoothingEnabled=false;
      for(const p of flying){
        const t=p.age/p.life;
        c.globalAlpha=p.permanent?1:Math.min(1,(1-t)*4);
        paint(c,p,t);
      }
      c.restore();
    }
  };
}
