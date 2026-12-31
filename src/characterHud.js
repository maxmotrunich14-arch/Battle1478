export const hudSize=1.3;
export const hudOffset=(resources)=>resources?40:15;

// Test the enemy's body against the HUD region in screen pixels, so camera
// zoom does not change the size of the readability area.
export function hudObscured(hero,actors,scale,resources){
  const top=hero.y-48-hudOffset(resources)/scale;
  const left=-36*hudSize-12,right=36*hudSize+12;
  const bottom=(resources?23:12)*hudSize+12;
  for(const enemy of actors){
    if(enemy===hero||!enemy.hp)continue;
    const x=(enemy.x-hero.x)*scale;
    const y=(enemy.y-top)*scale;
    if(x+22*scale>=left&&x-22*scale<=right&&
      y+30*scale>=-12&&y-48*scale<=bottom)return true;
  }
  return false;
}

export function hudOpacity(previous=1,obscured,dt){
  const target=obscured?.5:1;
  return target+(previous-target)*Math.exp(-9*Math.max(0,dt));
}
