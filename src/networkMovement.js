import {arena} from './arena.js';

// Identical movement rules for prediction, server validation and replay.
export function advance(body,x,y,ms){
  const norm=Math.max(1,Math.hypot(x,y));
  const distance=186*ms/1000;
  body.x+=x/norm*distance;
  body.y+=y/norm*distance;
  if(Math.abs(x/norm)>.05)body.facing=Math.sign(x);
  arena.confine(body);
}

export function reconcile(body,state,pending){
  while(pending.length&&pending[0].seq<=state.ack)pending.shift();
  body.x=state.x;
  body.y=state.y;
  body.facing=state.facing;
  for(const command of pending)advance(body,command.x,command.y,command.ms);
}
