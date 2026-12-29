import {characterPixel,makeSprite} from './player.js';
import {items} from './inventory.js';
import {stallFootprint} from './stallCollision.js';

export const stall={x:0,y:-210};
export const slotSpacing=96;
export const stallScale=.8;
export const footprint=stallFootprint(stall,stallScale);
export const apothecary={x:350,y:35};
const child=makeSprite([
  '      ####      ',
  '    ##nnnn##    ',
  '   #nppnnnmm#   ',
  '  #npnnnmmrmm#  ',
  '  #nnmmmmmfrn#  ',
  ' ##bbbbbbbmrm## ',
  ' #bcddbcbbbbbm# ',
  ' #dbbbfbbfbbbm# ',
  ' #bbf#fff#fsbm# ',
  ' #bsf#fff#fsbm# ',
  '  #fstffftsbm#  ',
  '   #ssfsssm##   ',
  '  #nn#eee#nn#   ',
  ' #pnm#fff#nnm#  ',
  ' #nnm#efe#nmm#  ',
  ' #ff#fffff#ff#  ',
  '  ##nnnmmm###   ',
  '   #bbbbbb#     ',
  '   #cc##cc#     ',
  '   ###  ###     '
],{'#':'#180f24',n:'#359f94',p:'#89ecd0',m:'#1a515b',b:'#662a26',c:'#b54b2a',d:'#ff9542',
  f:'#ffdfad',s:'#ed9c67',e:'#ffd066',r:'#fc516a',t:'#ee7960'});

function drawApothecary(c,t,sold){
  c.save();c.translate(apothecary.x,apothecary.y);
  c.fillStyle='#100e20aa';c.beginPath();c.ellipse(0,52,79,22,0,0,2*Math.PI);c.fill();
  c.drawImage(child,-38,-117+Math.round(Math.sin(t*3)*2),76,95);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  rect(-63,-37,126,92,'#201426');rect(-58,-31,116,81,'#86412c');
  for(let x=-54;x<=50;x+=18)rect(x,12,14,36,'#a55a37');
  rect(-69,-41,138,62,'#251424');rect(-65,-37,130,54,'#d7924d');
  rect(-61,-32,122,43,'#174651');rect(-61,-31,122,4,'#57b2a0');
  rect(-37,17,74,36,'#103343');rect(-34,19,68,30,'#288479');
  rect(-4,22,8,24,'#fff5c6');rect(-12,30,24,8,'#fff5c6');
  for(const side of [-1,1]){
    rect(side*52-6,-16,12,4,'#f6de9d');rect(side*52-2,-20,4,12,'#f6de9d');
  }
  if(!sold)glow(c,0,-9,49,'#ff878752');
  c.restore();
}
const signs={
  spear:['     ##','    ###','    ###','   #   ','  #    ',' #     ','#      '],
  bow:['###   #','   # # ','    #  ','   # # ','  #  # ',' #    #','#     #'],
  whip:['  #### ',' #    #',' # ## #','   #  #','    ## ','  ##   ','##     '],
  grimoire:[' ##### ','#######','#  #  #','#  #  #','#######',' ## ## ',' # # # ']
};
const peasant=makeSprite([
  '      ######      ',
  '     #yyyyyo#     ',
  '    #yyyyyyyo#    ',
  '    #bbbbbbbb#    ',
  '  ##yyyyyyyyyy##  ',
  ' #oooooooooooooo# ',
  '  ###bsssssbb###  ',
  '    #sf#ff#fs#    ',
  '    #sffffffs#    ',
  '    #bbffffbb#    ',
  '   #wwbbbbbbww#   ',
  '  #wwwbbbbbwwww#  ',
  '  #wwgbbbbgwwww#  ',
  '  #wwggbbgggwww#  ',
  '  #ssggggggggss#  ',
  '  #ff#gggggg#ff#  ',
  '  ###gggggggg###  ',
  '    #bbbybbb#     ',
  '    #ggggggg#     ',
  '    #bb###bb#     ',
  '   #bbb# #bbb#    ',
  '   ##### #####    '
],{'#':'#211320',y:'#f1c067',o:'#bb7639',b:'#743b26',f:'#ffd6a0',s:'#c08059',w:'#fff1d1',g:'#658556'});

function glow(c,x,y,r,color){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,'#ff963000');
  c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
}

function lantern(c,rect,x,y,t){
  c.save();c.translate(x,y);c.rotate(.035*Math.sin(t*1.6));
  rect(-2,0,4,27,'#d69b55');
  rect(-10,19,20,8,'#452735');rect(-17,26,34,42,'#211521');
  rect(-14,28,28,5,'#f1b455');rect(-12,34,24,25,'#f18a29');
  rect(-7,35,14,22,'#fff0a0');rect(-3,37,6,18,'#ffffe5');
  rect(-12,61,24,4,'#fcb44c');rect(-5,67,10,6,'#c17b41');
  glow(c,0,46,82+4*Math.sin(t*4)+2*Math.sin(t*9),'#ffac399d');
  c.restore();
}

function canopy(c,rect,visit,accent){
  // Stepped canvas folds, with a brass hem and scalloped edge.
  const dark=visit.number>1?'#253958':'#81283b';
  rect(-220,-226,440,60,'#211627');
  for(let i=0;i<13;i++){
    const x=(i-6)*40,cloth=i%2?accent:dark;
    for(let j=0;j<10;j++){
      const w=33+j*.8;
      const left=Math.round((i-6.5)*w);
      rect(left,-222+j*5,Math.ceil(w)+1,6,cloth);
      rect(left,-222+j*5,6,6,'#32163050');
    }
    rect(x-20,-173,40,17,'#241327');
    rect(x-19,-172,38,14,cloth);rect(x-15,-158,30,5,cloth);
    rect(x-11,-153,22,4,'#f1b965');rect(x-19,-170,38,5,'#4919364a');
  }
  rect(-224,-229,448,8,'#502433');rect(-221,-228,442,3,'#fbd78b');
  const name=visit.title??items[visit.specialty]?.shop??'Крестьянская лавка';
  c.font='bold 24px Georgia';c.textAlign='center';
  const w=Math.ceil(c.measureText(name).width/2)+30;
  rect(-w-5,-236,2*w+10,54,'#1c1421');rect(-w,-232,w*2,46,'#a86036');
  rect(-w,-232,w*2,4,'#ffdf92');rect(5-w,-226,w*2-10,35,'#49242a');
  for(const side of [-1,1]){
    const x=side*(w-14);
    rect(x-6,-211,12,5,accent);rect(x-2,-215,4,13,accent);
  }
  c.fillStyle='#fff0bb';c.fillText(name,0,-201);
}

function stockroom(c,rect,t,visit,accent){
  rect(-221,-189,442,160,'#1a1322');
  for(let i=-6;i<=6;i++){
    rect(i*32-14,-172,29,122,i%2?'#482636':'#3f2330');
    rect(i*32-13,-146,3,90,'#603039');
  }
  glow(c,0,-98,138,'#ffb94f62');
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    rect(183,-194,33,160,'#261722');rect(187,-169,24,130,'#914730');
    rect(190,-157,6,113,'#d18245');rect(185,-91,29,8,'#d89a55');
    rect(61,-79,115,25,'#261923');rect(61,-78,115,6,'#d18949');
    rect(65,-70,107,11,'#704032');
    if(side<0){
      for(let i=0;i<3;i++){
        const x=68+i*36,h=[24,38,30][i];
        rect(x,-80-h,29,h,'#25162a');rect(x+8,-91-h,13,16,'#b27948');
        rect(x+5,-83-h,19,6,'#ffdfa0');
        rect(x+4,-76-h,21,h-8,['#df4555','#48bba7','#9764bc'][i]);
        rect(x+7,-74-h,5,9,'#fff4c7');
      }
    }else{
      for(let i=0;i<3;i++){
        const x=72+(i%2)*10,y=-94-i*15;
        rect(x,y,73,15,['#924352','#68817a','#bf8042'][i]);
        rect(x+4,y+4,56,7,'#f1d498');rect(x+65,y,4,14,'#edbf64');
      }
      rect(156,-105,12,25,'#ffe6ac');rect(159,-115,6,10,'#ffc450');
      glow(c,162,-108,35,'#ffc04b88');
    }
    c.restore();
  }
  // The same 22-pixel standing height as the hero; the counter covers the legs.
  const pixel=characterPixel/stallScale;
  c.drawImage(peasant,-peasant.width*pixel/2,-60-16*pixel+Math.round(Math.sin(t*3)*2),
    peasant.width*pixel,peasant.height*pixel);
  if(visit.specialty){
    rect(177,-132,44,45,'#231929');rect(179,-130,40,41,accent);rect(182,-127,34,35,'#342236');
    signs[items[visit.specialty]?.icon??visit.specialty]?.forEach((row,y)=>{
      for(let x=0;x<row.length;x++)if(row[x]==='#')rect(185+x*4,-124+y*4,4,4,accent);
    });
  }
}

export function drawStall(c,visit,time){
  const accent=items[visit.specialty]?.color??'#f0bf78';
  c.save();c.imageSmoothingEnabled=false;
  drawApothecary(c,time,visit.healed);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  c.beginPath();c.ellipse(0,48,283,49,0,0,Math.PI*2);c.fillStyle='#120e1abf';c.fill();
  stockroom(c,rect,time,visit,accent);
  canopy(c,rect,visit,accent);
  for(const side of [-1,1]){
    lantern(c,rect,side*239,-156,time+side);
    if(visit.number>=3)lantern(c,rect,side*56,-158,time-side);
    // Trailing leaves on the roof corners.
    for(let i=0;i<9;i++){
      const x=side*(190+Math.min(61,i*10)),y=-233+i*i*1.15;
      rect(x-6,y,15,14,'#163930');rect(x-4,y,10,8,i%2?'#79b75e':'#488657');
      rect(x-4,y,5,4,'#adc75b');
    }
    for(let i=0;i<7;i++){
      const p=(time*.32+i*.37)%1;
      const x=side*(220+Math.sin(i*7+time)*28),y=-60-p*114;
      rect(x,y,3,3,`rgba(255,215,121,${Math.sin(p*Math.PI)})`);
    }
  }
  rect(-249,-61,498,141,'#21141c');
  for(let x=-240;x<230;x+=40){
    rect(x,50,37,23,'#80412e');rect(x,68,37,4,'#b46636');
    rect(x+15,59,6,6,'#372029');
  }
  rect(-254,-60,508,118,'#2a1820');rect(-249,-55,498,108,'#b67340');
  rect(-249,-55,498,6,'#efba75');rect(-249,44,498,6,'#eab36c');
  const cloth=c.createLinearGradient(0,-48,0,43);
  cloth.addColorStop(0,'#361a30');cloth.addColorStop(.42,'#702839');cloth.addColorStop(1,'#401b32');
  rect(-239,-48,478,91,cloth);
  for(let x=-232;x<232;x+=12){
    rect(x,-42,7,3,accent);rect(x,35,7,3,accent);
  }
  for(let i=-2;i<=2;i++){
    const x=i*slotSpacing;
    rect(x-3,-35,6,6,'#d8a260');
    if(i<2){
      rect(x+47,-26,2,51,'#c9976059');rect(x+45,-3,6,6,'#d39b5a');
    }
  }
  for(const x of [-250,231]){
    rect(x,-56,19,111,'#5b3327');rect(x+3,-52,12,103,'#ca8846');
    for(const y of [-45,40])rect(x+6,y,6,6,'#ffdf88');
  }
  c.restore();
}
