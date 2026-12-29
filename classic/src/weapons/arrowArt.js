// Pixel grid traced from the supplied arrow sprite (32 x 8).
const rows=[
  ' mm##mm                 aaa     ',
  ' mrsrsmm                #ffaaa  ',
  '##mrsssr##################feafa ',
  '##acbbbbbbbbeeeeebbbbbcefcbffeea',
  ' ##aacccccccccccccccccceecabbbb#',
  '##msssss##################bbb## ',
  ' mrsrrrm                #bbb##  ',
  ' mm##mm                 ###     '
];
const palette={
  '#':'#21141f',m:'#48101e',r:'#ce2c30',s:'#8a162f',
  b:'#b36731',c:'#8a4629',e:'#e69b37',f:'#ffe089',a:'#552823'
};
let sprite;
export function arrowSprite(){
  if(sprite||typeof document==='undefined')return sprite;
  sprite=document.createElement('canvas');
  sprite.width=32;sprite.height=8;
  const c=sprite.getContext('2d');
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++)if(palette[row[x]]){
      c.fillStyle=palette[row[x]];c.fillRect(x,y,1,1);
    }
  });
  return sprite;
}
