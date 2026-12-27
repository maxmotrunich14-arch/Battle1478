export function thrustExtension(progress){
  if(progress==null)return 0;
  const p=Math.max(0,Math.min(1,progress));
  if(p<.12)return 0;
  if(p<.36)return smooth((p-.12)/.24);
  if(p<.48)return 1;
  if(p<1)return 1-smooth((p-.48)/.52);
  return 0;
}
function smooth(t){return t*t*(3-2*t)}
