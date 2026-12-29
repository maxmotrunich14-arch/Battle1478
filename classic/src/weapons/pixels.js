// The same pixel grid is used for canvas sprites and scalable inventory icons.
const palette={
  '#':'#150f23',a:'#4d3040',b:'#804433',c:'#be6734',d:'#e8994c',e:'#ffce80',
  f:'#fff2bf',g:'#69738b',h:'#a0b4bf',i:'#e0f3ed',j:'#465069',k:'#fffdf0',
  r:'#8d2435',s:'#df3b44',t:'#ff8372',v:'#40205b',w:'#9350bc',x:'#e5a8ff',
  m:'#246461',n:'#54c69b',p:'#a4ffce'
};
const sword=[
  '      #','     #i#','     #ih#','    #kih#','    #ihg#','    #ihgj#',
  '    #ihgj#','    #ihbc#','    #hccj#','    #idbj#','    #ihgj#','    #ihg#',
  '    #ihgj#','    #hhgj#','    #cbgj#','    #dcbb#','    #ibcj#','    #ihgj#',
  ' #  #ihgj#  #','#d# #hgaj# #e#','#ec##jjjj##dc#',' #decdeeedcb#',
  '  ##bfedcb##','    #aba#','    #dba#','    #acb#','    #cba#','    #acb#',
  '    #eba#','   #becdb#','   #edcb#','    ####'
];
const stake=[
  '    #','   #f#','   #e#','  #fed#','  #fed#','  #fec#','  #edb#','  #edc#',
  '  #dcb#','  #dcb#',' #aabb#',' #febc#','  #eeb#','  #abd#','  #dcb#',
  '  #dcb#','  #dbb#','  #ccb#','  #dcb#','  #dcb#','  #dcb#','  #dcb#',
  '  #cba#','  #eba#','  #adb#','  #bea#','  #dba#','  #acb#','  #dcb#',
  '  #dcb#','  #dbb#','  #ccb#','  #dcb#','  #dcb#','  #cba#','  #ba#','   ##'
];
const bow=[
  ' ##',' #e#',' #cb##','  #edb##','   ##edb#','     #dcb#','      #cb#',
  '      #dc#','      #db#','      #cb#','     #edb#','     #dca#','     #aaa#',
  '     #feb#','     #adb#','     #bea#','     #dba#','     #adb#','     #eba#',
  '     #aca#','     #dcb#','      #db#','      #cb#','      #ed#','     #dcb#',
  '     #cb#','    #db#','   #edb#','  #edb#',' #ec##',' #b#',' ##'
];
const potion=[
  '     ######','    #fddccb#','    #edbcbb#','   #iiihhhgg#','   #hgjjjjgg#',
  '    #ig  gg#','   #ih    gg#','  #ki     hgg#',' #ki  tttssrjg#',
  ' #ihsttssrrrjg#','#kisstsfffrrrjg#','#ihtssrfffsrrjg#','#ihssfffffffrrg#',
  '#hgssfffffffrrg#',' #gsssrfffsrrg#',' #jgrrrfffrrgj#','  #jgrrrrrrgj#',
  '   ##ghhhgg##','     ######'
];
const grids={rustySword:sword,stake,poorBow:bow,tonic:potion,
  sword:sword.map(row=>row.replace(/[bcd]/g,(v,i)=>i%2?'j':'g')),
  spear:stake.map((row,i)=>i<9?row.replace(/[fedc]/g,v=>({f:'i',e:'h',d:'g',c:'j'})[v]):row),
  bow:bow.map(row=>row.replace(/[edc]/g,v=>({e:'p',d:'n',c:'m'})[v]))};
const textures=new Map();
function pixels(key,draw){
  grids[key].forEach((row,y)=>[...row].forEach((v,x)=>{
    if(palette[v])draw(x,y,palette[v]);
  }));
}
export function texture(key){
  if(!textures.has(key)){
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(...grids[key].map(row=>row.length));
    canvas.height=grids[key].length;
    const c=canvas.getContext('2d');
    pixels(key,(x,y,color)=>{c.fillStyle=color;c.fillRect(x,y,1,1)});
    textures.set(key,canvas);
  }
  return textures.get(key);
}

const icons=new Map();
export function pixelIcon(key){
  if(!['rustySword','poorBow','stake','tonic'].includes(key))return;
  if(icons.has(key))return icons.get(key);
  const paths={};
  pixels(key,(x,y,color)=>{paths[color]=(paths[color]??'')+`M${x} ${y}h1v1h-1Z`});
  const transform={rustySword:'translate(31 32) rotate(42) scale(2.16) translate(-7 -16)',
    stake:'translate(32 32) rotate(45) scale(2.04) translate(-4 -18)',
    poorBow:'translate(32 32) rotate(-43) scale(2.18) translate(-5 -16)',
    tonic:'translate(8 3) scale(3)'}[key];
  if(!transform)return;
  const string=key==='poorBow'?'<path d="M2 2 -3 16 2 30" stroke="#ffeab0" stroke-width=".8" fill="none"/>':'';
  const svg=`<svg viewBox="0 0 64 64" aria-hidden="true" shape-rendering="crispEdges" stroke="none"><g transform="${transform}">${string}${Object.entries(paths).map(([color,d])=>`<path fill="${color}" d="${d}"/>`).join('')}</g></svg>`;
  icons.set(key,svg);
  return svg;
}
