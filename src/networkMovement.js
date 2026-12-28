import {arena} from './arena.js';
import {blockMovement} from './cover.js';
import {startDodge,stepDodge} from './mobility.js';

// Identical movement rules for prediction, server validation and replay.
export function advance(body,x,y,ms,roll=false){
  const oldX=body.x,oldY=body.y;
  if(roll&&!body.dodge)startDodge(body,x,y);
  if(body.dodge){
    stepDodge(body,ms/1000);
    blockMovement(body,oldX,oldY);
    arena.confine(body);
    return;
  }
  body.dodgeCooldown=Math.max(0,(body.dodgeCooldown||0)-ms/1000);
  const norm=Math.max(1,Math.hypot(x,y));
  const distance=(body.speed||186)*ms/1000;
  body.x+=x/norm*distance;
  body.y+=y/norm*distance;
  blockMovement(body,oldX,oldY);
  if(Math.abs(x/norm)>.05)body.facing=Math.sign(x);
  arena.confine(body);
}

export function reconcile(body,state,pending){
  while(pending.length&&pending[0].seq<=state.ack)pending.shift();
  body.x=state.x;
  body.y=state.y;
  body.facing=state.facing;
  body.dodge=state.dodge?{...state.dodge}:null;
  body.dodgeCooldown=state.dodgeCooldown||0;
  for(const command of pending)advance(body,command.x,command.y,command.ms,command.roll);
}
