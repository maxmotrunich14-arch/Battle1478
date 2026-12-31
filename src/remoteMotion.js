// Smooth remote actors between 30 Hz server snapshots. Local prediction stays immediate.
export const remoteDelay=66;
const maxExtrapolation=60,maxSampleGap=500,teleportDistance=300,maxSamples=12;

function cleanDodge(dodge){
  return dodge&&Number.isFinite(dodge.x)&&Number.isFinite(dodge.y)
    ? {x:dodge.x,y:dodge.y,left:Number.isFinite(dodge.left)?dodge.left:0}
    : null;
}

export function pushSample(history,time,x,y,dodge=null){
  if(!Number.isFinite(time)||!Number.isFinite(x)||!Number.isFinite(y))return;
  const last=history.at(-1);
  if(last&&(time-last.t>maxSampleGap||Math.hypot(x-last.x,y-last.y)>teleportDistance))
    history.length=0;
  const sample={t:time,x,y,dodge:cleanDodge(dodge)};
  if(history.length&&time<=history.at(-1).t){
    history[history.length-1]=sample;
    return;
  }
  history.push(sample);
  while(history.length>maxSamples)history.shift();
}

export function sampleMotion(history,time){
  if(!history.length)return null;
  const copy=s=>({x:s.x,y:s.y,dodge:s.dodge?{...s.dodge}:null});
  if(time<=history[0].t)return copy(history[0]);
  if(history.length===1){
    const result=copy(history[0]);
    if(result.dodge&&time-history[0].t>=result.dodge.left*1000)result.dodge=null;
    return result;
  }
  const last=history.at(-1);
  if(time>=last.t){
    const prev=history.at(-2),result=copy(last);
    const span=last.t-prev.t,extra=Math.min(time-last.t,maxExtrapolation);
    if(span>0&&extra>0){
      result.x+=extra*(last.x-prev.x)/span;
      result.y+=extra*(last.y-prev.y)/span;
    }
    if(result.dodge&&time-last.t>=result.dodge.left*1000)result.dodge=null;
    return result;
  }
  for(let i=history.length-2;i>=0;i--){
    const a=history[i],b=history[i+1];
    if(time>=a.t&&time<=b.t){
      const k=b.t===a.t?1:(time-a.t)/(b.t-a.t),dodge=b.dodge||a.dodge;
      return {
        x:a.x+(b.x-a.x)*k,
        y:a.y+(b.y-a.y)*k,
        dodge:dodge?{...dodge}:null
      };
    }
  }
  return copy(history[0]);
}

export function smoothAngle(current,target,dt,rate=22){
  if(!Number.isFinite(current))return target;
  if(!Number.isFinite(target))return current;
  let delta=(target-current)%(Math.PI*2);
  if(delta>Math.PI)delta-=Math.PI*2;
  if(delta<-Math.PI)delta+=Math.PI*2;
  return current+delta*(1-Math.exp(-rate*Math.max(0,dt)));
}
