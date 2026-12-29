import { TAU, floorRadius, glow } from './arena.js';
import { buildStreets, crossesLot, connectHouse } from './streets.js';
import {buildings as types,createDistricts} from './districts.js';

// Only the central settlement has spawn points; distant repeats are scenery.
export function buildTown(ctx){
  const half=1536;
  const tile=document.createElement('canvas');
  tile.width=tile.height=2*half;
  let c=tile.getContext('2d');
  c.translate(half,half);
  let seed=77239;
  const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
  const pick=list=>list[rand(list.length)];
  const black='#0c111c',stone='#465262',light='#747e87';
  function box(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(color,width,...points){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function lamp(x,y){
    box(x-4,y,8,14,black);box(x-7,y-8,14,12,black);
    box(x-4,y-6,8,8,'#5ef6b5');
    glow(c,x,y-3,46,'#42ffb687');
    box(x-2,y-5,4,5,'#beffe2');
  }
  function tree(x,y){
    c.save();c.translate(x,y);c.scale(pick([1,-1]),1);
    box(-15,-2,30,7,'#0c131dbb');
    for(const [width,path] of [
      [10,[[0,2],[-4,-18],[3,-42],[0,-62]]],
      [6,[[-3,-15],[-21,-26],[-25,-48]]],
      [5,[[1,-32],[19,-41],[26,-66]]],
      [4,[[2,-47],[-11,-62],[-9,-77]]],
      [3,[[0,-61],[10,-76],[10,-87]]],
      [3,[[20,-45],[34,-49],[39,-59]]],
      [3,[[-23,-34],[-38,-39],[-42,-52]]],
      [3,[[-25,-42],[-16,-55]]]
    ]){
      line(black,width,...path);
      line('#393442',width*.32,...path.map(([a,b])=>[a-1,b]));
    }
    c.restore();
  }
  function windowAt(x,y){
    box(x-8,y-12,16,27,black);
    box(x-5,y-15,10,3,black);
    if(rand(5)){
      box(x-5,y-10,10,20,'#69e7ae');
      box(x-1,y-10,2,20,'#192635');box(x-5,y-4,10,3,'#192635');
      glow(c,x,y,38,'#47ffad64');
    }
    box(x-10,y+13,20,3,light);
  }
  function house(role){
    const w=58+rand(21);
    box(-w-8,-46,w*2+21,128,'#070d17ad');
    box(-w,-46,w*2,112,black);
    box(5-w,9,w*2-10,52,'#444252');
    for(let y=14;y<60;y+=10)box(6-w,y,w*2-12,2,'#262938');
    box(-w,53,w*2,10,'#252837');
    box(-15,27,30,39,black);box(-10,22,20,10,black);
    box(-11,63,22,4,'#604d46');box(-17,67,34,5,stone);
    for(const i of [-1,1])windowAt(i*(w-25),39);
    const roof=types[role].roof;
    // Shingled roofs with a stepped ridge, broken tiles and a chimney.
    for(let j=-5;j<=5;j++){
      const y=j*9-23,edge=w+10-Math.abs(j)*2;
      box(-edge-3,y-3,edge*2+6,13,black);
      box(-edge,y,edge*2,8,roof[j>0?1:0]);
      for(let x=-edge+rand(8);x<edge-10;x+=12){
        box(x,y,2,7,'#10172999');
        if(!rand(3))box(x+2,y,10,6,pick(roof));
      }
    }
    box(-w-12,-28,w*2+24,11,black);box(-w-10,-26,w*2+20,5,roof[2]);
    const chimney=pick([-1,1])*(w-19);
    box(chimney-10,-78,20,38,black);box(chimney-7,-78,14,31,stone);
    box(chimney-13,-83,26,14,light);box(chimney-9,-80,18,8,black);
    if(!rand(2)){
      for(let i=0;i<9;i++)box(-21+i*2,14-i*4,42-i*4,6,black);
      windowAt(0,5);
    }
    if(!rand(3))tree(w-19,73);
    if(role){
      const trim=roof[2];
      for(const s of [-1,1]){
        box(s*(w-7)-7,19,14,37,black);
        box(s*(w-7)-5,20,10,31,roof[1]);
        box(s*(w-7)-5,23,10,4,trim);
      }
      box(-27,-54,54,54,black);box(-24,-51,48,48,trim);box(-21,-48,42,42,roof[0]);
      if(role==='archer'){
        line(trim,5,[-14,-41],[1,-39],[12,-28],[14,-13]);
        line(light,2,[-14,-41],[14,-13]);
        line('#ffedbe',4,[-13,-14],[13,-40]);
        box(6,-42,10,5,trim);box(11,-42,5,10,trim);
      }else if(role==='veteran'){
        line(trim,6,[-15,-36],[-14,-18],[14,-18],[15,-36],[7,-28],[0,-41],[-7,-28],[-15,-36]);
        box(-4,-25,8,8,'#ff5d68');
      }else if(role==='brave'){
        for(const s of [-1,1]){
          line('#ffedbe',5,[-14*s,-12],[14*s,-42]);
          line(trim,5,[-16*s,-24],[-4*s,-13]);
        }
        for(const x of [-16,0,16])box(x-4,-64,8,11,trim);
      }else{
        box(-13,-40,26,21,trim);box(-8,-20,16,8,trim);
        for(const x of [-9,3])box(x,-33,6,7,black);
      }
    }
  }
  // The gate approaches, ring plaza and smaller lanes share a paving material.
  const paving=document.createElement('canvas');
  paving.width=paving.height=288;
  const pen=paving.getContext('2d');
  pen.fillStyle='#28303b';pen.fillRect(0,0,288,288);
  for(let y=0;y<288;y+=12){
    for(let x=-(y%24);x<288;x+=24){
      pen.fillStyle=pick(['#495363','#414c5b','#424e59','#525c66']);
      pen.fillRect(x,y,23,11);
      pen.fillStyle='#85909855';pen.fillRect(x+1,y,21,1);
      pen.fillStyle='#2c354355';pen.fillRect(x+rand(15),y+rand(9),6,2);
    }
  }
  const cobbles=c.createPattern(paving,'repeat');
  const plaza=782;
  const roads=[],lots=[];
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  function road(width,points){
    roads.push({width:width+20,points});
  }
  function circleRoad(radius,width){
    road(width,Array.from({length:145},(_,i)=>polar(radius,i*TAU/144)));
  }
  circleRoad(725,144);
  circleRoad(1008,54);
  const quarters=[
    [.39,1.00],[.59,1.15],[.43,.88],[.62,1.16]
  ];
  for(let q=0;q<4;q++){
    const a=q*TAU/4;
    road(90,[polar(floorRadius,a),polar(half,a)]);
    for(const [i,turn] of quarters[q].entries()){
      const t=a+turn;
      const bend=(i?1:-1)*.085;
      road(38,[polar(720,t),polar(1008,t),polar(1210,t+bend),polar(1470,t+bend)]);
    }
    // A dog-leg street along the back of the residential blocks.
    const pts=[[1290,0],[1290,380],[1200,625],[965,895],[710,1120],[410,1300],[0,1290]];
    road(48,pts.map(([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]));
    const sx=q===1||q===2?-1:1,sy=q>=2?-1:1;
    road(58,[[(q%2?895:965)*sx,(q%2?965:895)*sy],[1110*sx,1110*sy],[half*sx,1110*sy]]);
    road(44,[[1110*sx,1110*sy],[1110*sx,half*sy]]);
  }
  const streets=buildStreets(roads);
  box(-half,-half,half*2,half*2,'#1d3034');
  for(let i=0;i<44000;i++){
    box(rand(half*2)-half,rand(half*2)-half,rand(16)+3,rand(8)+3,
      pick(['#16242c','#25403b','#263439','#2f4541']));
  }
  c.lineJoin='round';
  for(const [extra,color] of [[12,black],[7,'#69727a'],[0,cobbles]]){
    for(const {width,points} of roads)line(color,width+extra,...points);
  }
  for(let i=0;i<128;i++){
    const a=i*TAU/128;
    if(i%32<2||i%32===31)continue;
    c.save();c.rotate(a);
    box(761,-16,6,32,'#8e8771');box(756,-16,3,32,'#262937');
    if(i%8===4){
      box(744,-10,20,20,'#212a38');box(747,-7,14,14,light);
    }
    c.restore();
  }
  // Reserve the entire footprint, including the eaves, trees and shadows.
  function reserve(x,y,w,h,spacing=6){
    const nearX=Math.max(0,Math.abs(x)-w),nearY=Math.max(0,Math.abs(y)-h);
    if(Math.hypot(nearX,nearY)<plaza+10||Math.abs(x)+w>half-6||Math.abs(y)+h>half-6)return false;
    if(lots.some(l=>Math.abs(l.x-x)<l.w+w+spacing&&Math.abs(l.y-y)<l.h+h+spacing))return false;
    for(const {width,points} of roads){
      for(let i=1;i<points.length;i++){
        if(crossesLot(points[i-1],points[i],{x,y,w,h},width/2+6))return false;
      }
    }
    lots.push({x,y,w,h});
    return true;
  }
  const buildings=[];
  function place(x,y,size){
    if(!reserve(x,y,103*size,92*size,24))return false;
    buildings.push({x,y,size,lot:lots.at(-1)});
    return true;
  }
  // Leave wider setbacks at the four main avenues than at the narrow lanes.
  // Distribute the buildings across the remaining frontage in each quarter.
  for(let q=0;q<4;q++){
    const a=q*TAU/4;
    const turns=[0,...quarters[q],TAU/4];
    for(let j=0;j<3;j++){
      const from=a+turns[j]+(j===0?65:28)/885;
      const span=a+turns[j+1]-(j===2?65:28)/885-from;
      const count=Math.max(2,Math.round(span*885/152));
      for(let k=0;k<count;k++){
        const angle=from+span*(k+.5)/count;
        const [x,y]=polar(880+rand(10),angle);
        for(const size of [.88,.8,.72,.64,.57,.49,.42]){
          if(place(x,y,size))break;
        }
      }
    }
  }
  for(let i=0;i<1800;i++){
    const x=rand(half*2)-half,y=rand(half*2)-half;
    if(Math.hypot(x,y)<1050)continue;
    place(x,y,i<430?.8+rand(20)/100:.5+rand(22)/100);
  }
  // Draw the same paths the infantry will use, and keep trees off them.
  const connected=buildings.filter(b=>connectHouse(b,streets,lots));
  const houses=connected.map(b=>b.data);
  const districts=createDistricts(houses);
  const paths=[];
  for(const {entrance} of connected){
    line('#384448',18,...entrance);
    line('#65707877',12,...entrance);
    for(let i=1;i<entrance.length;i++)paths.push([entrance[i-1],entrance[i]]);
  }
  for(let i=0;i<600;i++){
    const x=rand(half*2)-half,y=rand(half*2)-half;
    if(!paths.some(([a,b])=>crossesLot(a,b,{x,y,w:32,h:36}))&&reserve(x,y,32,36)){
      c.save();c.translate(x,y);c.scale(.68,.68);tree(0,43);c.restore();
    }
  }
  for(let i=0;i<32;i++){
    const a=(i+.5)*TAU/32;
    lamp(...polar(762,a));
  }
  for(let i=0;i<4;i++){
    for(const side of [-1,1]){
      for(const r of [835,962,1070,1230,1380]){
        const [x,y]=polar(r,i*TAU/4),[dx,dy]=polar(side*49,i*TAU/4+TAU/4);
        lamp(x+dx,y+dy);
      }
    }
  }
  for(let i=0;i<75;i++){
    glow(c,rand(2200)-1100,rand(2200)-1100,100+rand(140),'#8ab8c51c');
  }
  box(-half,-half,half*2,half*2,'#060c213b');
  const pattern=ctx.createPattern(tile,'repeat');
  pattern.setTransform(new DOMMatrix().translate(-half,-half));
  const sprites={};
  for(const role of Object.keys(types)){
    sprites[role]=Array.from({length:5},()=>{
      const sprite=document.createElement('canvas');
      sprite.width=224;sprite.height=208;
      c=sprite.getContext('2d');
      c.translate(112,104);
      house(role);
      return sprite;
    });
  }
  function drawHouses(pen,cx,cy,halfW,halfH){
    pen.save();pen.imageSmoothingEnabled=false;
    connected.forEach(({x,y,size,data},i)=>{
      if(Math.abs(cx-x)>halfW+120||Math.abs(cy-y)>halfH+120)return;
      const work=data.construction,t=work?.progress??0;
      const role=t>=.45?work.role:data.role;
      const height=!work?1:t<.45?1-(t/.45)**2:1-(1-(t-.45)/.55)**2;
      pen.save();pen.translate(x,y+72*size);pen.scale(size,size);
      if(work){
        for(let k=0;k<16;k++){
          const p=Math.max(0,1-Math.abs(t-.45)*2);
          pen.fillStyle=k%2?'#ac9483':'#586477';
          pen.fillRect((k%2?1:-1)*(18+k*6)*p,-(5+Math.abs(Math.sin(k*3))*58)*p,10,7);
        }
      }
      pen.scale(1,height);
      pen.drawImage(sprites[role][i%5],-112,-176);
      pen.restore();
    });
    pen.restore();
  }
  return {pattern,houses,drawHouses,...districts};
}
