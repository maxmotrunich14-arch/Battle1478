import {arena,TAU} from './arena.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const directions=Array.from({length:32},(_,i)=>({x:Math.cos(i*TAU/32),y:Math.sin(i*TAU/32)}));

// Score the entire path, so open ground behind a solid line isn't mistaken for a gap.
function passage(from,dir,length,obstacles){
  let clearance=100,blocker=null;
  for(const e of obstacles){
    const x=e.x-from.x,y=e.y-from.y;
    const along=x*dir.x+y*dir.y;
    if(along<=0)continue;
    const t=Math.min(length,along);
    const gap=Math.hypot(x-dir.x*t,y-dir.y*t)-e.radius-29;
    if(gap<clearance){clearance=gap;blocker=e}
  }
  return {clearance,blocker};
}

function findExit(center,near,rally,last){
  let best=null,score=-Infinity;
  for(const dir of directions){
    const end={x:center.x+dir.x*300,y:center.y+dir.y*300};
    const wall=Math.max(0,Math.hypot(end.x,end.y)-arena.radius+85);
    const {clearance,blocker}=passage(center,dir,300,near);
    let safety=300;
    for(const e of near)safety=Math.min(safety,distance(end,e));
    const continuity=last?dir.x*last.x+dir.y*last.y:0;
    const value=clearance*3+safety-wall*5-(rally?distance(end,rally)*.22:0)+continuity*75;
    if(value>score){
      score=value;
      best={dir,end,blocker:clearance<15?blocker:null};
    }
  }
  return best;
}

export function createArcherAI(sight=620){
  let exit=null,refresh=0;
  return function plan(dt,units,enemies,hero,called=false){
    const center={x:0,y:0};
    for(const u of units){center.x+=u.x/units.length;center.y+=u.y/units.length}
    const near=enemies.filter(e=>e.hp&&distance(center,e)<Math.max(300,sight));
    let closest=null,range=Infinity;
    for(const e of near){
      const d=distance(center,e);
      if(d<range){closest=e;range=d}
    }
    refresh-=dt;
    const returning=called&&distance(center,hero)>250;
    if(returning){exit=null;refresh=0}
    else if(range<215&&refresh<=0){
      exit=findExit(center,near,called?hero:null,exit?.dir);
      refresh=.65;
    }else if(range>285&&refresh<=0)exit=null;
    if(exit&&distance(center,exit.end)<65){exit=null;refresh=0}
    // The group stays where combat took it unless the player calls it back.
    const home={...center};
    if(called&&distance(center,hero)>125){
      const scale=110/distance(center,hero);
      home.x=hero.x+(center.x-hero.x)*scale;
      home.y=hero.y+(center.y-hero.y)*scale;
    }
    const focus=exit?.blocker?.hp?exit.blocker:closest;
    function goal(u){
      const dest=exit?.end??home;
      const pull=distance(u,center)>110 ? .65 : 0;
      const dx=dest.x-u.x+(center.x-u.x)*pull,dy=dest.y-u.y+(center.y-u.y)*pull;
      const d=Math.hypot(dx,dy);
      if(!exit&&d<68)return u;
      const obstacles=[hero,...near];
      let best=null,score=-Infinity;
      for(const dir of directions){
        const {clearance}=passage(u,dir,105,obstacles);
        const wall=Math.max(0,Math.hypot(u.x+dir.x*90,u.y+dir.y*90)-arena.radius+u.radius);
        const value=(dx*dir.x+dy*dir.y)/(d||1)*100+Math.min(10,clearance)*4-wall*4;
        if(value>score){best=dir;score=value}
      }
      const step=Math.min(75,exit?d:d-65);
      // In a closed ring, shoot through a weak point before moving into it.
      let travel=step;
      for(const e of near){
        const x=e.x-u.x,y=e.y-u.y,along=x*best.x+y*best.y;
        if(along<=0)continue;
        const chord=(e.radius+u.radius+3)**2-(x*best.y-y*best.x)**2;
        if(chord>0)travel=Math.min(travel,Math.max(0,along-Math.sqrt(chord)));
      }
      return {x:u.x+best.x*travel,y:u.y+best.y*travel,speed:exit?160:220};
    }
    return {focus,goal};
  };
}
