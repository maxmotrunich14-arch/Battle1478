import {advance} from './networkMovement.js';

const directions=[
  {x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}
];
// Patrol a square around the altar, well inside the arena's outer ring.
const legDistance=700;

export function stepTrainingBot(bot,dt){
  if(!bot?.hp||dt<=0)return;
  bot.patrolDirection??=0;
  bot.patrolDistance??=0;
  let remaining=dt;
  // Consume exact legs in the four cardinal directions around the centre.
  while(remaining>1e-8){
    const direction=directions[bot.patrolDirection];
    const legLeft=legDistance-bot.patrolDistance;
    const ms=Math.min(remaining,legLeft/(bot.speed||186))*1000;
    const oldX=bot.x,oldY=bot.y;
    advance(bot,direction.x,direction.y,ms);
    const travelled=Math.hypot(bot.x-oldX,bot.y-oldY);
    bot.vx=ms?(bot.x-oldX)/(ms/1000):0;
    bot.vy=ms?(bot.y-oldY)/(ms/1000):0;
    if(travelled<.01){
      bot.patrolDirection=(bot.patrolDirection+1)%directions.length;
      bot.patrolDistance=0;
      // A blocked leg can be skipped without losing the rest of this tick.
      remaining=Math.max(0,remaining-ms/1000);
      continue;
    }
    bot.facing=direction.x<0?-1:direction.x>0?1:bot.facing;
    bot.patrolDistance+=travelled;
    remaining-=ms/1000;
    if(bot.patrolDistance>=legDistance-.01){
      bot.patrolDirection=(bot.patrolDirection+1)%directions.length;
      bot.patrolDistance=0;
    }
  }
}
