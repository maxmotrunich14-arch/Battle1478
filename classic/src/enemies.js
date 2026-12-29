import { TAU, arena } from './arena.js';
import { makeSprite, makeTintedSprite, player, characterHeight,characterPixel } from './player.js';
import { sfx } from './audio.js';
import { createBones } from './bones.js';
import {boneCurrency} from './boneCurrency.js';
import {createFear,fearRules,nearbyLoss} from './fear.js';
import {createCallers,spectatorRoutes} from './spectators.js';
import {units,skeletonDamage} from './units/catalog.js';
import {createArenaLoot} from './arenaLoot.js';
import {archerChance,equipArcher,aimArcher,senseHero,shootArrow,flyArrows} from './units/skeletonArcher.js';
import {drawArcherBow} from './units/archerVisual.js';
import {drawArrow} from './weapons/visuals/arrow.js';
import {createRounds,braveLimit,prepareSkeleton,waveSize,gateThreshold,createHouseSpawner,houseSpawnChance,finishFrightened} from './rounds.js';
import {stepLunge,endDuel,rollTemperament,lungeRules} from './mobility.js';
import {packSprite} from './weapons/pack.js';
import {hordeSpeed} from './units/formation.js';
import {rectangleOverlap,insideTowerFront} from './units/hitbox.js';
import {updateLines,escapeSpeed} from './units/archerLine.js';
import {armiesEnabled,musterGate,marchGate,finishMuster,cornerPost,marchArmy} from './units/army.js';
import {watchTraffic,fleeStep} from './units/footwork.js';
import {drawSkeletonStats} from './units/debug.js';
import {regroup,rectangle,crowd,formationRows,formRectangle,retainCommander,applyFormationStats,findRallyPoint,outOfCombat,fillVacancies,patrolPlace,relativePlace,updateHorde} from './units/formation.js';
import skeletonTextureUrl from '../art/units/infantry-texture.png';
import skeletonBladeTextureUrl from '../art/units/blade-texture.png';
import braveModelUrl from '../art/units/brave-unit.webp';
import veteranModelUrl from '../art/units/veteran-unit.webp';

const HURT_FLASH=.28,HURT_FADE=.16,HP_REVEAL=.85;
// Dim the flash on the skeleton sprite when hit.
const HIT_GLOW_SCALE=.25;

export const {infantry,brave,veteran}=units;
const {conscript,agitator}=units;
const recruitment={chance:.05,min:10,max:20,range:165};
const veteranChance=.1,equipTime=1.15;

const boneInk={
  '#':'#181522',w:'#fff3d8',b:'#d7c4a1',s:'#a99a8a',r:'#cf586b',
  d:'#604557',g:'#e8b96e',m:'#8da7bf',h:'#fffdf3',p:'#d9858d'
};
const intact=[
  '     ####     ',
  '   ##wwww##   ',
  '  #wwwwwwww#  ',
  ' #wwwwwwwwww# ',
  '#ww##wwww##ww#',
  '#ww#hwwwwh#ww#',
  '#wwwwwwwwwwww#',
  ' #wwpwwwwpww# ',
  '  #wwbwwwwb#  ',
  '   ##bbbb##   ',
  '  ##dddddd##  ',
  ' #ddbbddbbdd# ',
  ' #dbbdbbdbbd# ',
  '#dddbbbdbbbdd#',
  '#ddddggdddddd#',
  ' #dddddddddd# ',
  '  #dddddddd#  ',
  '  ##dddddd##  ',
  '   ########   '
];
const cracked=Object.assign([...intact],{
  2:'  #wsswwwww#  ',
  3:' #wwswwwwwww# ',
  11:' #ddbbddbbdd# ',
  12:' #dbbdbbdbbd# '
});
const wounded=Object.assign([...cracked],{
  0:'     ###      ',
  1:'   ##wwww##   ',
  2:'  #wwwwwwww#  ',
  3:' #wswwwwwwww# ',
  4:'#ww##wwww##ww#',
  6:'#wwwwwwwwwsww#',
  11:' #ddbbddbbdd# ',
  13:'#ddd#dddddddd#',
  15:' #ddddddgdd#  '
});
const shattered=Object.assign([...wounded],{
  0:'      ##      ',
  1:'    ##ww##    ',
  2:'   #wwwwww#   ',
  3:'  #wwwwwwww#  ',
  4:' #ww##ww##ww# ',
  5:' #ww#hww#hww# ',
  6:' #wwwwwwwwww# ',
  7:'  #wwpwwpww#  ',
  8:'   #wwbwww#   ',
  9:'    ##bbb##   ',
  11:'  #dbbdbbdd#  ',
  12:'  #dbbdbbdb#  ',
  13:'  #dddddddd#  ',
  14:'  #ddggdddd#  ',
  15:'   #dddddd#   ',
  16:'   #dddddd#   ',
  17:'    #dddd#    ',
  18:'     ####     '
});
const boneFoot=makeSprite(['#b##','#s##','#bb#','####'],boneInk);
const blade=makeSprite([
  '   #   ',
  '  #h#  ',
  ' #hhm# ',
  ' #hmm# ',
  ' #hmm# ',
  ' #hmm# ',
  ' #hmm# ',
  ' #hmm# ',
  '#######',
  '#ggggg#',
  ' ##s## ',
  '  #b#  ',
  '  #s#  ',
  '  #g#  ',
  '  ###  '
],boneInk);
const boneHitTint='rgba(255,222,126,.92)';
const boneFootHurt=makeTintedSprite(boneFoot,boneHitTint);
const bladeHurt=makeTintedSprite(blade,boneHitTint);
const skeletonTexture=new Image();
const combatIcons=import.meta.glob('../art/combat/swords*.png',{eager:true,query:'?url',import:'default'});
const combatIcon=new Image();
const swords=combatIcons['../art/combat/swords.png']??combatIcons['../art/combat/swords.png.png'];
if(swords)combatIcon.src=swords;
let skeletonTextureHurt=null;
skeletonTexture.onload=()=>{skeletonTextureHurt=makeTintedSprite(skeletonTexture,boneHitTint)};
skeletonTexture.src=skeletonTextureUrl;
const braveModel=new Image(),veteranModel=new Image();
let braveModelHurt=null,veteranModelHurt=null;
braveModel.onload=()=>{braveModelHurt=makeTintedSprite(braveModel,boneHitTint)};
veteranModel.onload=()=>{veteranModelHurt=makeTintedSprite(veteranModel,boneHitTint)};
braveModel.src=braveModelUrl;
veteranModel.src=veteranModelUrl;
const skeletonBladeTexture=new Image();
let skeletonBladeTextureHurt=null;
skeletonBladeTexture.onload=()=>{skeletonBladeTextureHurt=makeTintedSprite(skeletonBladeTexture,boneHitTint)};
skeletonBladeTexture.src=skeletonBladeTextureUrl;
const steel={'#':'#141528',d:'#31405a',m:'#69839e',s:'#abcee0',w:'#f3fcff',g:'#ffbd49',r:'#bb3038'};
const breastplate=[
  ' ###     ### ',
  '#wss#####ssw#',
  '#smwwsswwwms#',
  '#mdssswsssmd#',
  ' ##mmswsmm## ',
  '  #dmmsmmd#  ',
  '  #mdmsmdm#  ',
  '   #ddmdd#   ',
  '   #######   '
];
const iron=makeSprite(breastplate,steel);
const gilded=makeSprite(Object.assign([...breastplate],{
  1:'#wgg#####ggw#',3:'#gdssgggssdg#',4:' ##mggrggm## ',5:'  #dmmgmmd#  ',7:'   #ggggg#   '
}),steel);
const shield=makeSprite([
  '   #####   ',
  ' ##wsssm## ',
  '#wsmmmmmms#',
  '#smddgddmm#',
  '#sddgggddm#',
  '#mdggwggdm#',
  '#mddgggddm#',
  '#mdddgddmd#',
  ' #mddddd#  ',
  '  #smmm#   ',
  '   #sm#    ',
  '    ##     '
],steel);
const swordPixels=[
  '    #    ',
  '   #w#   ',
  '  #wws#  ',
  ...Array(8).fill('  #wsm#  '),
  '  #sgs#  ',
  '##sgggs##',
  '#gggrggg#',
  '###sgs###',
  '   #r#   ',
  '   #r#   ',
  '   #g#   ',
  '    #    '
];
const veteranSword=makeSprite(swordPixels,steel);
const ironSword=makeSprite(swordPixels,{...steel,g:'#a9c2d4'});
const armorer=makeSprite([
  '    ####    ',
  '   #mmmm#   ',
  '  #mddddm#  ',
  ' #md####dm# ',
  ' #d#rr#rr## ',
  ' #dd####dd# ',
  '  #mddddm#  ',
  ' ##smmmms## ',
  '#md#ssss#dm#',
  '#dd#mmmm#dd#',
  ' ##ddmmdd## ',
  '  ########  '
],steel);

function drawDelivery(c,u){
  const t=1-u.equip/equipTime,angle=Math.atan2(u.y,u.x);
  const nx=Math.cos(angle),ny=Math.sin(angle);
  const source=arena.radius+195;
  if(t<.6){
    c.save();
    c.imageSmoothingEnabled=false;
    c.globalAlpha=Math.min(1,(.6-t)*5);
    c.translate(source*nx,source*ny);
    c.drawImage(armorer,-30,-31,60,60);
    for(const side of [-1,1]){
      const reach=15+27*Math.sin(Math.min(1,t/.4)*Math.PI);
      c.drawImage(boneFoot,-nx*reach-ny*side*26-8,-ny*reach+nx*side*26-8,16,16);
    }
    c.restore();
  }
  for(const side of [-1,1]){
    const progress=Math.min(1,Math.max(0,(t-(side>0 ? .12 : 0))/.68));
    const pickup=Math.max(0,(t-.8)*5);
    const out=(source-Math.hypot(u.x,u.y))*(1-progress),across=side*(26+8*progress);
    const x=u.x+out*nx-across*ny;
    const y=u.y+out*ny+across*nx+18*progress;
    c.save();
    c.translate(x+(u.x-x)*pickup,y+(u.y-y)*pickup-95*4*progress*(1-progress)-18*pickup);
    c.rotate(side*((1-progress)*TAU+.5*(1-pickup)));
    c.imageSmoothingEnabled=false;
    if(side<0)c.drawImage(gilded,-29,-20,58,40);
    else{
      c.scale(4.5,4.5);c.translate(0,6);
      drawSkeletonWeapon(c,veteran.weapon,blade,t);
    }
    c.restore();
  }
}
const looks=[intact,cracked,wounded,shattered].map(rows=>{
  const body=makeSprite(rows,boneInk);
  return {normal:{foot:boneFoot,body,blade},
    flash:{foot:boneFootHurt,body:makeTintedSprite(body,boneHitTint),blade:bladeHurt}};
});

export const fearFace=makeSprite([
  '    #####    ',
  '  ##vvvvv##  ',
  ' #vvwwwwwvv# ',
  '#vwwwwwwwwwv#',
  '#ww##www##ww#',
  '#w#wwwww#waw#',
  '#ww##www##wa#',
  '#vw##www##wv#',
  '#vwww###wwwv#',
  ' #vw#####wv# ',
  ' #vv##p##vv# ',
  '  ##vvvvv##  ',
  '    #####    '
],{'#':'#1d1036',v:'#b890ff',w:'#fff3ff',a:'#53deff',p:'#ff87b3'});

export function drawFearMark(c,u,scale,time){
  const size=Math.max(36,18/scale);
  const phase=u.phase??0;
  const x=u.x+Math.sin(time*21+phase)*2-(u.hpReveal>0?u.hitSign*size:0);
  const y=u.y-(u===player?92:60)-size+Math.sin(time*6+phase)*4;
  c.drawImage(fearFace,x-size/2,y,size,size);
}

const brokenBone=makeSprite([
  '          rr        ',
  '  ###    rr    ###  ',
  ' #www#  rr    #www# ',
  '#wwww###r   ###wwww#',
  '#swwwww# r #wwwwwws#',
  ' #wwww# rrr #wwwww# ',
  '#wwwwww#  r#wwwwwww#',
  '#ssww### rr ###wwss#',
  ' #sss#  rr    #sss# ',
  '  ###   r      ###  ',
  '       r            '
],{'#':'#391727',w:'#fff9dc',s:'#eab287',r:'#ff404b'});

function drawFearSmoke(c,u,t){
  c.save();
  for(let i=0;i<12;i++){
    const age=(t*1.45+u.phase+i/12)%1;
    const a=i*2.4+u.phase;
    const x=Math.cos(a)*(25+age*15)-(u.fear?.vx||0)*age*.22;
    const y=32+Math.sin(a)*9-age*30-(u.fear?.vy||0)*age*.22;
    const r=5+age*11;
    c.globalAlpha=Math.sin(age*Math.PI)*.74;
    c.fillStyle=i%3===0?'#e2adff':i%3===1?'#ab59ff':'#742ace';
    c.beginPath();c.ellipse(x,y,r,r*.78,0,0,TAU);c.fill();
  }
  c.restore();
}

function drawRallyIcon(c,rally,t){
  const x=rally.leader.x,y=rally.leader.y-104;
  const pulse=1+Math.sin(t*8)*.055;
  c.save();c.translate(x,y);c.scale(pulse,pulse);
  c.beginPath();c.arc(0,0,21,0,TAU);
  c.fillStyle='#101722eF';c.fill();
  c.lineWidth=2.5;c.strokeStyle='#c5cdd1';c.stroke();
  // A war horn reads clearly as a call to gather, even at small scale.
  c.fillStyle='#d9c18b';c.strokeStyle='#4b4140';c.lineWidth=2;
  c.beginPath();c.moveTo(-12,-5);c.lineTo(-4,-5);c.lineTo(7,-12);
  c.lineTo(7,12);c.lineTo(-4,5);c.lineTo(-12,5);c.closePath();c.fill();c.stroke();
  c.fillStyle='#e6e8dc';c.fillRect(-15,-6,4,12);
  c.strokeStyle='#d1d7d9';c.lineWidth=2;
  for(let i=0;i<3;i++){
    const x0=10+i*3;
    c.globalAlpha=1-i*.17;
    c.beginPath();c.arc(2,0,x0,-.83,.83);c.stroke();
  }
  c.restore();
}

function drawRallyWaves(c,rally,elapsed){
  const progress=Math.max(0,Math.min(1,1-(rally.end-elapsed)/regroup.duration));
  c.save();
  for(let i=0;i<3;i++){
    const phase=(progress+i/3)%1;
    const radius=Math.max(10,rally.range*phase);
    c.globalAlpha=.2+.58*(1-phase);
    c.strokeStyle='#b8c1c8';
    c.lineWidth=2+5*(1-phase);
    c.beginPath();c.ellipse(rally.x,rally.y+27,radius,radius*.48,0,0,TAU);c.stroke();
    c.globalAlpha=.13+.25*(1-phase);
    c.lineWidth=1;
    c.beginPath();c.ellipse(rally.x,rally.y+27,radius+5,radius*.48+3,0,0,TAU);c.stroke();
  }
  c.restore();
}

const happyFace=makeSprite([
  '   #####   ',
  ' ##yyyyy## ',
  ' #yyyyyyy# ',
  '#yy#yyy#yy#',
  '#yy#yyy#yy#',
  '#yyyyyyyyy#',
  '#y#yyyyy#y#',
  '#yy#####yy#',
  ' #yyyyyyy# ',
  ' ##yyyyy## ',
  '   #####   '
],{'#':'#401d12',y:'#ffdf4b'});
function drawFearStandard(c,t,festive=false){
  const wave=Math.sin(t*6)*.65;
  c.fillStyle='#21152e';c.fillRect(-1,-23,2,28);
  c.fillStyle='#e0a758';c.fillRect(-.5,-22,1,26);
  c.fillStyle='#ffe4a6';c.fillRect(-1,-24,2,2);
  c.beginPath();c.moveTo(.5,-21);c.lineTo(15,-21+wave);
  c.lineTo(12.5,-15+wave);c.lineTo(15,-9+wave);c.lineTo(.5,-9);c.closePath();
  c.fillStyle=festive?'#157a65':'#65269e';c.fill();c.strokeStyle='#ffce84';c.lineWidth=.65;c.stroke();
  c.drawImage(festive?happyFace:fearFace,1.5,-20+wave*.35,10,10);
}

function drawSkeletonWeapon(c,weapon,edge,t,iron=false){
  if(weapon==='standard')drawFearStandard(c,t);
  else if(weapon==='spear'){
    const spear=packSprite('spear');
    if(spear)return c.drawImage(spear,-1.6,-14.5,3.2,29);
    c.fillStyle='#693923';c.fillRect(-1,-18,2,24);
    c.fillStyle='#ffc777';c.fillRect(0,-18,1,24);
    c.fillStyle='#ebf2fa';c.beginPath();c.moveTo(0,-23);c.lineTo(-2,-16);c.lineTo(2,-16);c.fill();
  }else if(weapon==='sword'){
    c.drawImage(iron?ironSword:veteranSword,-2.75,-9,5.5,11);
  }else if(skeletonBladeTexture.complete&&skeletonBladeTexture.naturalWidth){
    const texture=edge===bladeHurt&&skeletonBladeTextureHurt?skeletonBladeTextureHurt:skeletonBladeTexture;
    // The 16×16 blade points diagonally up-right; its grip is at (3.5, 12.5).
    // Align it with the upright swords before applying the shared swing.
    c.save();
    c.rotate(-Math.PI/4);
    c.scale(.55,.55);
    c.drawImage(texture,-3.5,-12.5);
    c.restore();
  }else c.drawImage(edge,-3.5,-11);
}

export function drawSkeleton(c,u,t){
  if(!u.hp)return;
  const hurrying=u.state==='street'||u.state==='entering';
  const moving=!u.holding&&u.state!=='waiting'&&u.tactic!=='heal'&&
    (u.tactic!=='fight'||!u.inReach||u.type.weapon==='bow');
  const step=moving?Math.sin(t*(hurrying?17:10)*u.pace+u.phase):0;
  const swing=Math.max(0,1-(t-u.lastStrike)/.28);
  c.save();c.translate(u.x,u.y);
  if(u.tactic==='heal'){
    const y=-43-u.healTime*14;
    c.fillStyle='#72f7aa';c.fillRect(-3,y-7,6,16);c.fillRect(-8,y-2,16,6);
  }
  c.fillStyle='#080f1b99';c.beginPath();c.ellipse(0,28,24,8,0,0,TAU);c.fill();
  if(!hurrying&&u.pack?.boost>0&&moving){
    c.fillStyle='#c4b79655';
    for(let puff=0;puff<3;puff++){
      const drift=(t*95+u.phase*29+puff*28)%68;
      c.globalAlpha=.5-puff*.11;
      c.fillRect(-u.facing*(24+drift),20+(puff%2)*7,10+puff*3,3);
    }
    c.globalAlpha=1;
  }
  if(u.fear||(u.type.brave&&u.tactic==='retreat'))drawFearSmoke(c,u,t);
  const body=(look,isFlash=false)=>{
    c.save();
    c.scale(u.facing*4.5,4.5);
    c.imageSmoothingEnabled=false;
    c.translate(step*(hurrying?.62:.32),-Math.abs(step)*(hurrying?1.25:.65));
    c.rotate(u.lunge?(u.lunge.charge>0?-.16:.32):step*(hurrying?.105:.065));
    const custom=u.type.brave?braveModel:u.type.veteran?veteranModel:null;
    const customReady=!!custom?.complete&&!!custom.naturalWidth;
    const customHurt=u.type.brave?braveModelHurt:veteranModelHurt;
    const texture=customReady
      ?(isFlash&&customHurt?customHurt:custom)
      :skeletonTexture.complete&&skeletonTexture.naturalWidth
        ?(isFlash&&skeletonTextureHurt?skeletonTextureHurt:skeletonTexture)
        :null;
    if(texture){
      const height=characterHeight/characterPixel,width=height*texture.width/texture.height;
      c.drawImage(texture,-width/2,34/characterPixel-height,width,height);
    }else c.drawImage(look.body,-7,-11);
    if(u.type.brave||u.type.veteran){
      if(!customReady)c.drawImage(u.type.brave?iron:gilded,-6.5,-1);
    }
    if(u.home&&u.state==='walk'){
      c.restore();
      return;
    }
    if(u.type.weapon==='bow'){
      c.translate(0,-8/4.5);
      c.scale(u.facing/4.5,1/4.5);
      drawArcherBow(c,u);
      c.restore();
      return;
    }
    c.translate(5.5,3+step*.25);
    if(u.type.weapon==='standard')c.rotate(.06+step*.04+.32*Math.sin(swing*Math.PI));
    else if(u.type.weapon==='spear')c.rotate(.48+step*.05+1.05*Math.sin(swing*Math.PI*.65));
    else c.rotate(.23+step*.07+1.48*Math.sin(swing*Math.PI*.65));
    if(u.state==='walk'&&u.type.agitator)drawFearStandard(c,t,true);
    else drawSkeletonWeapon(c,u.type.weapon,look.blade,t,u.type.brave);
    c.restore();
  };
  const health=u.hp/u.maxHp;
  const look=looks[health<=.25?3:health<=.6?2:health<.9999?1:0];
  body(look.normal,false);
  const flash=Math.min(1,(u.hurtFlash||0)/HURT_FADE);
  if(flash>0){
    c.save();
    c.globalAlpha=flash*HIT_GLOW_SCALE;
    body(look.flash,true);
    c.restore();
  }
  c.restore();
}

// Floating damage events are detached from units, so even the killing blow remains visible.
function recordDamageNumbers(u,numbers){
  const hits=u.damageHits;
  if(!hits?.length)return;
  for(let i=0;i<hits.length;i++){
    const hit=hits[i];
    numbers.push({x:hit.x,y:hit.y,amount:hit.amount,sign:hit.sign,
      stack:i-(hits.length-1)/2,age:0,life:.86,
      color:hit.amount>=5?'#ffe06c':'#fff2ce'});
  }
  hits.length=0;
  if(numbers.length>96)numbers.splice(0,numbers.length-96);
}

function updateDamageNumbers(numbers,dt){
  for(let i=numbers.length-1;i>=0;i--){
    numbers[i].age+=dt;
    if(numbers[i].age>=numbers[i].life)numbers.splice(i,1);
  }
}

function drawDamageNumber(c,n,scale){
  const fontSize=Math.max(20,22/scale);
  const x=n.x+n.stack*30/scale+n.sign*n.age*12/scale;
  const y=n.y-n.age*42/scale;
  const label=`-${Number(n.amount.toFixed(1))}`;
  c.save();
  c.globalAlpha=Math.min(1,(n.life-n.age)*4);
  c.font=`900 ${fontSize}px monospace`;
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.lineWidth=5/scale;c.strokeStyle='#171321';
  c.shadowColor=n.color;c.shadowBlur=9/scale;
  c.strokeText(label,x,y);c.fillStyle=n.color;c.fillText(label,x,y);
  c.restore();
}

// Banners mark the current living leader of each arena-formed assault pack.
const EMBLEMS={
  skull:{
    cloth:['#b23a48','#5e1627'],trim:'#ffd479',ink:'#2a1118',bone:'#fff2d2',
    art:[
      '   #####   ',
      '  #######  ',
      ' ######### ',
      '###########',
      '###..#..###',
      '###..#..###',
      '###########',
      ' ######### ',
      '  ##.#.##  ',
      '  ##.#.##  '
    ]
  }
};

function drawBannerEmblem(c,look,cx,cy,cell){
  const art=look.art,rows=art.length,cols=art[0].length;
  const x0=Math.round(cx-cols*cell/2),y0=Math.round(cy-rows*cell/2);
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const mark=art[row][col];
    if(mark===' ')continue;
    c.fillStyle=mark==='#'?look.bone:look.ink;
    c.fillRect(x0+col*cell,y0+row*cell,cell+.5,cell+.5);
  }
}

// Draw all formation rings before bodies, so one fighter's ring can never
// paint over the head of a nearby fighter drawn earlier in the list.
function drawFormationGroundMark(c,u,t){
  if(u.hp<=0||u.fear||(u.type.brave&&u.tactic==='retreat')||(!u.column&&!u.pack&&!u.line))return;
  c.save();c.translate(u.x,u.y);
  if(u.column){
    c.strokeStyle='#c485ff';c.lineWidth=3;
    c.beginPath();c.ellipse(0,28,32,11,0,0,TAU);c.stroke();
  }else{
    const color=u.line?'#ff922e':'#ff3947';
    const pulse=u.line?.warning?1.15+.13*Math.sin(t*20):1+Math.sin(t*4+u.phase)*.06;
    c.beginPath();c.ellipse(0,28,38*pulse,14.5*pulse,0,0,TAU);
    c.fillStyle=color+'38';c.fill();c.strokeStyle=color;c.lineWidth=4;c.stroke();
    c.beginPath();c.ellipse(0,28,47*pulse,18*pulse,0,0,TAU);
    c.strokeStyle=color+'55';c.lineWidth=2.5;c.stroke();
  }
  c.restore();
}

function drawPackBanner(c,u,t){
  const look=EMBLEMS[u.type.emblem]??EMBLEMS.skull;
  const x=u.x,baseY=u.y-42,topY=u.y-136;
  const curl=Math.sin(t*3.1+u.phase)*4.5;
  c.save();
  c.lineCap='butt';
  // Pole and diamond finial.
  c.strokeStyle='#24131b';c.lineWidth=6;
  c.beginPath();c.moveTo(x,baseY);c.lineTo(x,topY);c.stroke();
  c.strokeStyle='#c99a54';c.lineWidth=2;
  c.beginPath();c.moveTo(x-.5,baseY);c.lineTo(x-.5,topY+3);c.stroke();
  c.fillStyle=look.trim;c.strokeStyle='#24131b';c.lineWidth=2;
  c.beginPath();c.moveTo(x,topY-12);c.lineTo(x+7,topY-4);c.lineTo(x,topY+5);c.lineTo(x-7,topY-4);c.closePath();
  c.fill();c.stroke();
  // Swallow-tailed cloth waving in the wind.
  const left=x+2,top=topY+3,w=58,h=40,right=left+w,bottom=top+h,notch=right-11;
  c.beginPath();
  c.moveTo(left,top);
  c.quadraticCurveTo(left+w*.52,top+curl,right,top+3+curl);
  c.lineTo(notch,(top+bottom)/2+curl*.55);
  c.lineTo(right,bottom+curl);
  c.quadraticCurveTo(left+w*.52,bottom-1+curl,left,bottom);
  c.closePath();
  const cloth=c.createLinearGradient(left,top,right,bottom);
  cloth.addColorStop(0,look.cloth[0]);cloth.addColorStop(1,look.cloth[1]);
  c.fillStyle=cloth;c.fill();
  c.strokeStyle=look.trim;c.lineWidth=2.5;c.lineJoin='round';c.stroke();
  c.strokeStyle='#ffffff2e';c.lineWidth=1.5;
  c.beginPath();c.moveTo(left+4,top+7+curl*.15);c.quadraticCurveTo(left+w*.35,top+10+curl*.5,notch-4,(top+bottom)/2+curl*.4);c.stroke();
  drawBannerEmblem(c,look,left+27,top+h/2+curl*.32,2.2);
  c.restore();
}

// Only the actual commander or crowd's standard bearer carries the banner.
function drawPackBanners(c,fighters,t){
  for(const u of fighters){
    if(u.army?.bearer===u&&u.hp){
      drawPackBanner(c,u,t);
      c.fillStyle='#ffdc70';c.fillRect(u.x-5,u.y-154,10,10);
      continue;
    }
    if(u.line?.bearer===u&&u.hp)drawPackBanner(c,u,t);
    if(!u.pack||!u.hp)continue;
    if((u.pack.bearer??u.pack.leader)===u){
      if(!u.pack.horde)drawPackBanner(c,u,t);
    }
  }
}

function march(u,squad,dt){
  if(u.pause>0){
    u.pause-=dt;u.holding=u.pause>0;
    return false;
  }
  // Follow a moving waypoint so a blocked junction cannot stall the whole wave.
  const unit=u.guide??={x:u.x,y:u.y,path:u.path,next:1,speed:u.streetSpeed};
  const arrived=advanceGuide(unit,dt);
  const dx=unit.x-u.x,dy=unit.y-u.y,d=Math.hypot(dx,dy);
  const step=Math.min(1,u.streetSpeed*dt/(d||1));
  u.x+=dx*step;u.y+=dy*step;
  const gate=arena.gates[squad.gateIndex];
  return arrived&&Math.hypot(u.x-gate.x,u.y-gate.y)<=390+squad.members.length*15;
}

function advanceGuide(unit,dt){
  if(unit.pause>0){
    unit.pause-=dt;
    if(unit.pause<=0)unit.holding=false;
    return false;
  }
  let budget=unit.speed*dt;
  while(unit.next<unit.path.length){
    const point=unit.path[unit.next],dx=point.x-unit.x,dy=point.y-unit.y;
    const length=Math.hypot(dx,dy);
    // A pedestrian pushed past a junction need not fight back to its exact centre.
    if(unit.state==='walk'&&!point.pause&&unit.next+1<unit.path.length&&length<18){
      unit.next++;continue;
    }
    if(length>budget){
      unit.x+=dx*budget/length;unit.y+=dy*budget/length;
      return false;
    }
    budget-=length;
    unit.x=point.x;unit.y=point.y;
    unit.next++;
    if(point.pause){
      unit.pause=point.pause;unit.holding=true;
      unit.facing=unit.x>0?-1:1;
      return false;
    }
  }
  return true;
}

// Scatter the rally points across the paved ring, keeping the gate mouth free.
function swarmSpots(count,at){
  const spots=[];
  const radius=arena.radius+290;
  for(let i=0;i<count;i++){
    let best,clearance=-1;
    for(let attempt=0;attempt<24;attempt++){
      const angle=(Math.random()-.5)*(150+count*29)/radius;
      const r=radius+Math.random()*70-35;
      const point=at(r*Math.cos(angle)-arena.radius,r*Math.sin(angle));
      let gap=Infinity;
      for(const p of spots)gap=Math.min(gap,Math.hypot(p.x-point.x,p.y-point.y));
      if(gap>clearance){best=point;clearance=gap}
      if(gap>infantry.radius*2+3)break;
    }
    spots.push(best);
  }
  return spots;
}

function makeFighter(type,position,{facing=1,state='combat',tactic='chase',path=[],enteredAt=Infinity,training=false}={}){
  return {
    ...position,type,hp:type.hp,radius:state==='combat'?type.radius:18,facing,lastStrike:-1,fearMeter:createFear(type.fearBase),
    temperament:rollTemperament(),
    attackTimer:.2+Math.random()*.35,
    pace:.87+Math.random()*.26,phase:Math.random()*TAU,turnRate:1.4+Math.random()*1.7,
    state,tactic,healTime:0,path,pack:null,maxHp:type.hp,enteredAt,training,
    hurtFlash:0,hpReveal:0,hitCount:0,hitSign:1,damageHits:[],
    hit(amount,direction,source){
      if(!this.hp||amount<=0)return;
      const before=this.hp;
      this.hp=Math.max(0,this.hp-amount);
      if(!this.hp)this.killSource=source;
      if(this.hp===before)return;
      if(!this.training)this.fearMeter.damage(before,this.hp);
      this.hurtFlash=HURT_FLASH;
      this.hpReveal=HP_REVEAL;
      this.hitCount++;
      this.hitSign=this.hitCount%2?1:-1;
      this.damageHits.push({amount:before-this.hp,x:this.x,y:this.y-72,sign:this.hitSign});
      const dir=Number.isFinite(direction)?direction:Math.atan2(this.y-player.y,this.x-player.x);
      (this.boneHits??=[]).push(dir);
      sfx.hit(this.x,this.y,player);
      if(!this.hp)sfx.skeletonDeath(this.x,this.y,player);
    }
  };
}

function setDeparture(u,home,gateIndex,spot){
  const gate=arena.gates[gateIndex];
  const path=streetLane(home.routes[gateIndex].slice(0,-1));
  while(path.length>1&&Math.hypot(path.at(-1).x-gate.x,path.at(-1).y-gate.y)<249)path.pop();
  path.push(spot);
  const streetSpeed=u.type.speed*u.pace*2;
  Object.assign(u,home.door,{path,streetSpeed,homeId:home.id,state:'street',pause:0,holding:false});
}

function streetLane(path){
  const offset=18+Math.random()*10;
  return path.map((p,i)=>{
    if(!i||i===path.length-1||p.pause)return p;
    const dx=path[i+1].x-path[i-1].x,dy=path[i+1].y-path[i-1].y;
    const scale=offset/(Math.hypot(dx,dy)||1);
    return {...p,x:p.x-dy*scale,y:p.y+dx*scale};
  });
}

export function makeSquad(gateIndex,roster){
  const gate=arena.gates[gateIndex],nx=gate.x/arena.radius,ny=gate.y/arena.radius;
  const at=(out,side)=>({x:gate.x+nx*out-ny*side,y:gate.y+ny*out+nx*side});
  const spots=swarmSpots(roster.length,at);
  const members=roster.map(type=>makeFighter(type,{x:0,y:0},{state:'recruiting'}));
  return {gateIndex,members,spots,at,nx,ny,ready:null,recruited:0,braves:0};
}

function approachGate(u,squad,dt){
  if(u.muster)return marchGate(u,dt);
  const {nx,ny,at}=squad;
  const side=u.y*nx-u.x*ny;
  const lane=side<0?-43:43;
  const out=u.x*nx+u.y*ny-arena.radius;
  const goal=at(Math.abs(side)>150||Math.abs(side)>100-u.radius&&out>250?290:-55,lane);
  const dx=goal.x-u.x,dy=goal.y-u.y;
  const step=Math.min(1,u.streetSpeed*dt/(Math.hypot(dx,dy)||1));
  u.x+=dx*step;u.y+=dy*step;
}

// Resolve contact gradually, without bouncing or snapping apart on deep overlaps.
function softPush(overlap,step){
  return Math.min(overlap*(1-Math.exp(-19*step)),300*step);
}
function pushSkeletonRects(a,b,step){
  const sameBlock=a.pack&&a.pack===b.pack&&a.pack.formation==='rectangle';
  const contact=rectangleOverlap(a,b);
  if(!contact)return;
  const push=sameBlock?softPush(contact.overlap,step):
    Math.max(softPush(contact.overlap,step),contact.overlap*.88);
  return contact.axis==='x'
    ?{x:contact.direction*push,y:0}
    :{x:0,y:contact.direction*push};
}

// Neighbouring cells only: spectators share the road with the gate queues.
function separateWalkers(outside,walkers,dt){
  const cells=new Map();
  function add(u,resolve){
    const col=Math.floor(u.x/48),row=Math.floor(u.y/48);
    const key=row*4096+col;
    if(resolve){
      for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
        const neighbours=cells.get(key+y*4096+x);
        if(!neighbours)continue;
        for(const v of neighbours){
          const dx=u.x-v.x,dy=u.y-v.y,d=Math.hypot(dx,dy);
          const gap=u.radius+v.radius+3;
          if(d>=gap)continue;
          const push=softPush(gap-d,dt),share=u.pause>0?.92:v.pause>0?.08:v.state==='walk'?.5:.85;
          const px=push*(d?dx/d:1),py=push*(d?dy/d:0);
          u.x+=px*share;u.y+=py*share;
          v.x-=px*(1-share);v.y-=py*(1-share);
        }
      }
    }
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(u);
  }
  for(const {u} of outside)add(u,false);
  for(const u of walkers)add(u,true);
  for(const u of walkers){
    const r=Math.hypot(u.x,u.y),limit=arena.radius+u.radius+12;
    if(r&&r<limit){u.x*=limit/r;u.y*=limit/r}
  }
}

function separateOutside(squads,fighters,elapsed,dt,walkers){
  const outside=[];
  for(const squad of squads)for(const u of squad.members){
    if(u.state!=='recruiting'&&u.state!=='combat')outside.push({u,squad});
  }
  separateWalkers(outside,walkers,dt);
  const passes=6,step=dt/passes;
  for(let pass=0;pass<passes;pass++){
    for(let i=0;i<outside.length;i++){
      const {u}=outside[i];
      for(let j=i+1;j<outside.length;j++){
        const v=outside[j].u;
        const dx=v.x-u.x,dy=v.y-u.y;
        // Narrow outdoor lanes use the small street bodies, not combat rectangles.
        const gap=u.radius+v.radius+3;
        if(dx*dx+dy*dy>=gap*gap)continue;
        const d=Math.hypot(dx,dy);
        const push=softPush(gap-d,step);
        const x=(d?dx/d:1)*push,y=(d?dy/d:0)*push;
        let share=.5;
        if(u.state==='entering'&&v.state==='entering'){
          // Give the front of the queue priority through the narrow doorway.
          const {nx,ny}=outside[i].squad;
          const ahead=dx*nx+dy*ny;
          if(Math.abs(ahead)>12)share=ahead>0 ? .15 : .85;
        }
        u.x-=x*share;u.y-=y*share;v.x+=x*(1-share);v.y+=y*(1-share);
      }
    }
    for(const {u,squad} of outside){
      const {nx,ny}=squad;
      // The tower faces are 100 units from the centre of the passage.
      const side=u.y*nx-u.x*ny,limit=100-u.radius;
      const out=u.x*nx+u.y*ny-arena.radius;
      if(u.state!=='entering'){
        const r=Math.hypot(u.x,u.y),min=arena.radius+u.radius+12;
        if(r<min){u.x*=min/r;u.y*=min/r}
        if(insideTowerFront(side,out,u.radius)){
          const push=250+u.radius-out;
          u.x+=nx*push;u.y+=ny*push;
        }
        continue;
      }
      if(out<250+u.radius&&Math.abs(side)>limit){
        if(Math.abs(side)>150){
          const push=side-Math.sign(side)*Math.max(200+u.radius,Math.abs(side));
          u.x+=ny*push;u.y-=nx*push;
        }else if(out>250&&Math.abs(side)-limit>250+u.radius-out){
          const push=250+u.radius-out;
          u.x+=nx*push;u.y+=ny*push;
        }else{
          const push=side-Math.sign(side)*limit;
          u.x+=ny*push;u.y-=nx*push;
        }
      }
      if(out<95)for(const v of fighters){
        const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy);
        const overlap=u.radius+v.radius+3-d;
        if(overlap>0&&d){
          const push=softPush(overlap,step)/d;
          v.x+=dx*push;v.y+=dy*push;
        }
      }
    }
  }
  for(const {u} of outside){
    if(u.state==='street')watchTraffic(u,dt);
    if(u.state==='entering'&&Math.hypot(u.x,u.y)<=arena.radius-u.type.radius){
      u.state='combat';u.radius=u.type.radius;u.enteredAt=elapsed;fighters.push(u);
    }
  }
}

function formationSpeed(pack,march=false){
  if(pack.formation==='rectangle')return rectangle.speed;
  if(pack.formation==='crowd')return march?1:1.3;
  return 1;
}
const formationRange=arena.radius*2/3; // One third of the arena diameter.
const fightsWounded=u=>u.type.reformed||u.type.veteran||u.pack?.veteran;
const critical=u=>u.hp<=1||u.hp<u.maxHp*.1;
const available=u=>u.hp>0&&!u.fear&&u.tactic!=='heal'&&u.tactic!=='retreat'&&(fightsWounded(u)||!critical(u));

function updateRally(rally,fighters,hero,elapsed,targets){
  const free=fighters.filter(u=>!u.muster&&!u.pack&&!u.fear&&!u.type.reformed&&u.type.weapon!=='bow');
  const idle=u=>available(u)&&outOfCombat(u,targets);
  if(!rally){
    const starters=free.filter(u=>idle(u)&&elapsed-u.enteredAt>=regroup.delay&&
      Math.hypot(u.x-hero.x,u.y-hero.y)>formationRange);
    const canLead=s=>{
      const range=regroup.join*(s.type.veteran?2:1);
      return starters.filter(u=>u.type===infantry&&Math.hypot(u.x-s.x,u.y-s.y)<=range).length>=rectangle.min-1;
    };
    const seed=starters.find(s=>s.type.veteran&&canLead(s))||
      free.find(s=>s.type.brave&&idle(s));
    if(!seed)return null;
    const range=regroup.join*2;
    const center=seed.type.brave?findRallyPoint(seed,free.filter(u=>u.type===infantry&&idle(u)),range,rectangle.min-1):seed;
    if(!center)return null;
    rally={leader:seed,x:center.x,y:center.y,range,end:elapsed+regroup.duration};
  }
  const leader=rally.leader;
  const calling=leader.type.brave;
  const near=u=>Math.hypot(u.x-rally.x,u.y-rally.y)<=rally.range;
  for(const u of free){
    if((u===leader||u.type===infantry&&near(u))&&idle(u))u.rally=rally;
    else if(u.rally===rally)u.rally=null;
  }
  const gathered=free.filter(u=>u.rally===rally);
  const minimum=rectangle.min;
  if(gathered.includes(leader)&&(!calling||gathered.length>=minimum)&&
    (elapsed+1e-8<rally.end||!near(leader)))return rally;
  for(const u of gathered){
    u.rally=null;
    if(u.tactic==='gather')u.tactic='chase';
  }
  const members=gathered.filter(near);
  if(members.includes(leader)&&members.length>=minimum){
    members.sort((a,b)=>Number(b===leader)-Number(a===leader)||b.hp-a.hp||b.maxHp-a.maxHp||
      Math.hypot(a.x-rally.x,a.y-rally.y)-Math.hypot(b.x-rally.x,b.y-rally.y));
    if(!calling)members.length=Math.min(rectangle.max,members.length-members.length%2);
    formRectangle(members,leader);
  }
  return null;
}

function checkFear(u){
  if(u.fear||!u.fearMeter.scared)return;
  u.fearMeter.horde=false;
  u.pack=null;u.column=null;u.patrol=null;u.rally=null;
  u.slot=null;u.assaultTarget=null;u.lastStrike=-1;u.equip=0;
  u.tactic='flee';
  u.fear={direction:Math.random()<.5?-1:1,turnIn:0,vx:0,vy:0};
}

function disband(pack,retreating=null){
  for(const u of pack.members){
    u.fearMeter.horde=false;
    u.pack=null;u.slot=null;u.assaultTarget=null;
    u.lastStrike=-1;u.healTime=0;
    if(u.training){u.tactic='idle';u.holding=true;continue}
    if(u===retreating){
      u.tactic='retreat';
      continue;
    }
    u.tactic='chase';
    u.fearMeter.add(fearRules.disband);
    checkFear(u);
  }
}

function updatePacks(fighters,targets,dt){
  const packs=new Set(fighters.map(u=>u.pack).filter(Boolean));
  for(const pack of packs){
    pack.members=pack.members.filter(u=>u.hp>0&&u.pack===pack);
    const woundedLeader=pack.members.find(u=>u.type.brave&&critical(u));
    const lostCommander=!retainCommander(pack,veteran);
    if(lostCommander||woundedLeader||(!pack.reformed&&!pack.veteran&&pack.members.length<regroup.minimum)){
      disband(pack,woundedLeader);
      packs.delete(pack);
      continue;
    }
    fillVacancies(pack);
    const active=pack.members.filter(u=>u.training||available(u));
    if(pack.reformed&&!active.includes(pack.leader)){
      pack.leader=active.filter(u=>!u.type.agitator).sort((a,b)=>b.hp-a.hp||b.maxHp-a.maxHp)[0]||active[0]||pack.members[0];
      pack.waiting=true;
    }
    pack.line=active.includes(pack.leader)?[pack.leader,...active.filter(u=>u!==pack.leader)]:active;
    if(targets)updateHorde(pack,targets,dt);
  }
  const formingBlock=fighters.filter(u=>u.rally&&available(u)).length>=rectangle.min;
  for(const u of fighters)applyFormationStats(u,formingBlock);
  return packs;
}

// Plan all positions from one snapshot, before any skeleton moves.
function planAssault(pack,targets,dt){
  const {leader,line}=pack;
  if(!line.length)return;
  const target=pack.target=nearestTarget(leader,targets);
  if(!target)return;
  if(pack.army&&!pack.horde&&pack.formation==='rectangle')return marchArmy(pack.army,target,dt);
  if(pack.army&&pack.horde)pack.army.anchor=null;
  const dx=target.x-leader.x,dy=target.y-leader.y,d=Math.hypot(dx,dy);
  if(pack.formation==='crowd'){
    pack.bearer=pack.bearer.hp>0&&pack.bearer.pack===pack?pack.bearer:leader;
    pack.target=nearestTarget(pack.bearer,targets);
    pack.engaged=true;
    return;
  }
  if(pack.horde)return;
  // Aim inside the 300-unit horde trigger so rounding cannot stall a charge.
  const engageAt=280;
  if(pack.phase==='march'&&d<=formationRange+.01){
    pack.phase='forming';
    pack.formTime=0;
    pack.waiting=true;
  }
  const march=pack.phase==='march';
  const block=pack.formation==='rectangle';
  const speed=leader.type.speed*regroup.bonus*formationSpeed(pack,march);
  const stride=speed*Math.min(...line.map(u=>u.pace))*dt;
  // Limit the distance the rear rank has to cover during a turn.
  const aim=Math.atan2(dy,dx);
  const previous=pack.heading??aim;
  const turn=Math.atan2(Math.sin(aim-previous),Math.cos(aim-previous));
  const rows=block?formationRows(pack.capacity):0;
  const depth=block?55+26*Math.ceil(pack.capacity/rows):96*Math.floor(line.length/2);
  const limit=Math.min(3*dt,1.6*stride/Math.max(1,depth));
  const rotation=Math.max(-limit,Math.min(limit,turn));
  pack.heading=previous+rotation;
  const nx=Math.cos(pack.heading),ny=Math.sin(pack.heading);
  // A newly promoted leader may still be walking up from the second rank.
  const anchor=block&&pack.places.get(leader).movingFrom?
    line.find(u=>!pack.places.get(u).movingFrom)??leader:leader;
  let shiftX=0,shiftY=0;
  for(const [i,u] of line.entries()){
    const row=Math.ceil(i/2),side=i%2?-1:1;
    let back=row*(march?82:76),across=i===0?0:side*(march?42:58*row);
    if(block){
      ({back,across}=relativePlace(pack,u,anchor));
      back*=40/56;across*=38/52;
    }
    const x=anchor.x-nx*back-ny*across,y=anchor.y-ny*back+nx*across;
    u.slot={x,y,radius:u.radius,turnStep:Math.abs(rotation)*Math.hypot(back,across)};
    // Shift the formation inward when a rank would cross the wall.
    const bound={x:x+shiftX,y:y+shiftY,radius:u.radius};
    arena.confine(bound);
    shiftX=bound.x-x;shiftY=bound.y-y;
  }
  let error=0;
  for(const u of line){
    const slot=u.slot;
    slot.x+=shiftX;slot.y+=shiftY;
    arena.confine(slot);
    slot.lag=Math.max(0,Math.hypot(slot.x-u.x,slot.y-u.y)-slot.turnStep);
    if(block&&slot.lag<5)delete pack.places.get(u).movingFrom;
    error=Math.max(error,slot.lag);
  }
  // Different thresholds prevent constant stop/start around the same distance.
  if(pack.phase==='forming')pack.formTime+=dt;
  pack.waiting=error>(pack.waiting?10:42)||(pack.phase==='forming'&&pack.formTime<.45);
  if(!pack.waiting&&pack.phase==='forming')pack.phase='charge';
  // Advance toward the target even while the rear ranks are turning.
  // A rear rank obstructed by another group must not stop the vanguard forever.
  pack.waitTime=pack.waiting?(pack.waitTime??0)+dt:0;
  const pace=pack.waiting?(block&&pack.waitTime>1.2 ? .55 : 0):1;
  const advance=Math.min(stride*pace,Math.max(0,d-(march?formationRange:engageAt)));
  for(const u of line){
    const slot=u.slot;
    slot.x+=dx/(d||1)*advance;
    slot.y+=dy/(d||1)*advance;
    const base=speed*u.pace*dt;
    slot.step=Math.min(3*base,base*(1+slot.lag/36)+slot.turnStep);
  }
}

function nearestTarget(unit,targets){
  let best=null,bestDistance=Infinity;
  for(const target of targets){
    if(!target||target.hp<=0)continue;
    const d=Math.hypot(target.x-unit.x,target.y-unit.y);
    if(d<bestDistance){best=target;bestDistance=d}
  }
  return best;
}

function recruit(u,column,type){
  u.type=type;
  u.fearMeter.changeRole(type.fearBase+(u.roundBonus??0));
  u.radius=crowd.radius;
  u.fear=null;
  u.column=column;
  u.tactic='recruit';
  u.attackTimer=type.attackInterval*(.2+Math.random()*.3);
  column.members.push(u);
}

function promote(u){
  const {min,max}=recruitment;
  const column={bearer:u,members:[],goal:min+Math.floor(Math.random()*(max-min+1)),
    direction:u.fear.direction,turnIn:u.fear.turnIn};
  recruit(u,column,agitator);
}

function updateColumns(fighters,targets,dt){
  const columns=new Set(fighters.map(u=>u.column).filter(Boolean));
  // Snapshot before any column attacks, so multiple last bearers all commit.
  const onlyColumns=fighters.every(u=>u.column||u.patrol);
  if(onlyColumns&&!columns.size){
    for(const u of fighters){u.patrol=null;u.tactic='chase'}
  }
  for(const group of columns){
    const a=group.bearer;
    group.members=group.members.filter(u=>u.hp>0&&u.column===group);
    if(!a.hp||a.column!==group){
      // An unfinished column stays on the perimeter until another bearer passes.
      for(const u of group.members){
        u.column=null;u.tactic='patrol';
        u.patrol={direction:group.direction,turnIn:group.turnIn};
      }
      continue;
    }
    for(const u of fighters){
      if(group.members.length>=group.goal)break;
      if(u.pack||u.column||u.type.weapon==='bow'||u.type.agitator||(!u.fear&&!u.patrol))continue;
      if(Math.hypot(u.x-a.x,u.y-a.y)>recruitment.range)continue;
      u.patrol=null;
      recruit(u,group,conscript);
    }
    if(group.members.length>=group.goal||onlyColumns||group.members.length===fighters.length){
      const target=nearestTarget(a,targets)||a;
      const members=group.members.filter(u=>u!==a);
      members.sort((u,v)=>Math.hypot(u.x-target.x,u.y-target.y)-Math.hypot(v.x-target.x,v.y-target.y));
      members.push(a);
      const pack={tactic:'assault',formation:'crowd',reformed:true,members,leader:members[0],
        bearer:a,phase:'crowd',waiting:false,engaged:true,target};
      for(const u of members){
        u.column=null;u.pack=pack;u.tactic='chase';
      }
      continue;
    }
    const x=a.x,y=a.y;
    moveAlongWall(a,group,dt);
    for(const u of group.members)if(u!==a){
      u.x+=a.x-x;u.y+=a.y-y;
      driftInCrowd(u,a,dt);
    }
  }
}

// Independent wandering and a soft pull near the boundary, without assigned positions.
function driftInCrowd(u,center,dt){
  u.phase+=dt*u.turnRate;
  const dx=center.x-u.x,dy=center.y-u.y,d=Math.hypot(dx,dy);
  const pull=Math.max(0,(d/crowd.range-.45)*2);
  const step=u.type.speed*dt;
  const vx=.34*Math.cos(u.phase)+pull*dx/(d||1);
  const vy=.34*Math.sin(u.phase*.73)+pull*dy/(d||1);
  u.x+=vx*step;u.y+=vy*step;
  if(Math.abs(vx)>.15)u.facing=Math.sign(vx);
}

function moveAlongWall(u,fear,dt,threat){
  const radius=Math.hypot(u.x,u.y);
  let angle=radius>0?Math.atan2(u.y,u.x):u.phase;
  let nextRadius=radius;
  if(u.tactic==='flee'){
    const edge=arena.radius-u.radius-14;
    const x=u.x,y=u.y;
    fleeStep(u,threat,dt,u.type.retreatSpeed*u.pace*escapeSpeed(u.escapeLeft),edge);
    fear.vx=(u.x-x)/(dt||1);fear.vy=(u.y-y)/(dt||1);
    if(Math.hypot(u.x,u.y)>=edge-2){
      u.tactic='patrol';
      fear.turnIn=20+Math.random()*30;
    }
    return;
  }else{
    fear.turnIn-=dt;
    if(fear.turnIn<=0){
      fear.direction*=-1;
      fear.turnIn+=20+Math.random()*30;
    }
    // Offset opposing paths so two walkers can pass along the wall.
    const lane=arena.radius-u.radius-(u.type.agitator?108:fear.direction>0?14:100);
    const step=(u.type.agitator?u.type.speed*1.3:u.type.fightSpeed*u.pace)*dt;
    nextRadius+=Math.max(-step,Math.min(step,lane-radius));
    angle+=fear.direction*step/Math.max(1,nextRadius);
  }
  const x=Math.cos(angle)*nextRadius,y=Math.sin(angle)*nextRadius;
  fear.vx=(x-u.x)/(dt||1);fear.vy=(y-u.y)/(dt||1);
  if(Math.abs(fear.vx)>1)u.facing=Math.sign(fear.vx);
  u.x=x;u.y=y;
}

function updateTactic(u,hero,fighters,dt,targets){
  u.holding=false;
  if(u.fear||u.column||u.pack||u.rally||u.patrol||(!fightsWounded(u)&&critical(u)))endDuel(u);
  if(u.column)return;
  if(u.fear&&u.tactic==='patrol'&&!u.fearMeter.scared){
    u.fear=null;u.tactic='chase';
  }
  if(u.fear||u.patrol){
    const fleeing=u.tactic==='flee';
    const threat=nearestTarget(u,targets)||hero;
    if(u.fear&&u.tactic==='patrol'&&Math.hypot(u.x-threat.x,u.y-threat.y)<280)u.tactic='flee';
    moveAlongWall(u,u.fear||u.patrol,dt,threat);
    // Exactly one roll on reaching the perimeter, only for wounded survivors.
    if(fleeing&&u.tactic==='patrol'&&u.type===infantry&&u.hp<u.maxHp&&Math.random()<recruitment.chance)promote(u);
    return;
  }
  const type=u.type;
  const edge=arena.radius-u.radius-12;
  const distance=Math.hypot(u.x,u.y);
  if(!fightsWounded(u)&&u.tactic!=='heal'&&critical(u)){
    u.tactic='retreat';
    u.lastStrike=-1;
  }
  if(u.tactic==='heal'){
    if(type===infantry&&!u.healRolled){
      u.healRolled=true;
      if(Math.random()<veteranChance)u.equip=equipTime;
    }
    if(u.equip>0){
      u.equip=Math.max(0,u.equip-dt);
      if(!u.equip){
        u.type=veteran;
        u.fearMeter.horde=false;
        u.fearMeter.changeRole(veteran.fearBase+(u.roundBonus??0));
        u.pack=null;u.slot=null;u.assaultTarget=null;
      }
      return;
    }
    if(distance<edge-20){
      u.tactic='retreat';u.healTime=0;
    }else{
      u.healTime+=dt;
      if(u.healTime>=type.healInterval){
        u.healTime-=type.healInterval;
        u.hp=Math.min(u.maxHp,u.hp+1);
        if(u.hp===u.maxHp){u.tactic='chase';u.healTime=0;u.healRolled=false}
      }
      return;
    }
  }
  if(u.tactic==='retreat'){
    const threat=nearestTarget(u,targets)||hero;
    fleeStep(u,threat,dt,type.retreatSpeed*u.pace*escapeSpeed(u.escapeLeft),edge);
    if(Math.hypot(u.x,u.y)>=edge-2&&Math.hypot(u.x-threat.x,u.y-threat.y)>190)u.tactic='heal';
    return;
  }

  if(u.muster){
    u.tactic='march';u.assaultTarget=null;
    return marchGate(u,dt);
  }
  if(u.standardAt){
    const dx=u.standardAt.x-u.x,dy=u.standardAt.y-u.y,d=Math.hypot(dx,dy);
    const k=Math.min(1,type.speed*1.45*dt/(d||1));
    u.x+=dx*k;u.y+=dy*k;u.holding=d<2;u.tactic='standard';
    if(Math.abs(dx)>3)u.facing=Math.sign(dx);
    return;
  }
  if(u.rally){
    u.tactic='gather';
    const dx=u.rally.x-u.x,dy=u.rally.y-u.y,d=Math.hypot(dx,dy);
    u.holding=d<=65;
    if(!u.holding){
      const step=Math.min(d-65,type.speed*u.pace*dt)/d;
      u.x+=dx*step;u.y+=dy*step;
      if(Math.abs(dx)>3)u.facing=Math.sign(dx);
    }
    return;
  }
  const assault=u.pack?.tactic==='assault';
  const target=assault&&!u.pack.engaged?u.pack.target:nearestTarget(u,targets);
  u.assaultTarget=target||hero;
  if(type.weapon==='bow')return aimArcher(u,dt,[...hero.guards,...hero.spirits],Math.random,fighters);
  if(!assault&&stepLunge(u,u.assaultTarget,dt,Math.random,fighters))return;
  const dx=u.assaultTarget.x-u.x,dy=u.assaultTarget.y-u.y;
  const d=Math.hypot(dx,dy);
  if(d<=type.fightRange)u.tactic='fight';
  else if(d>type.fightRange+60)u.tactic='chase';
  if(Math.abs(dx)>3)u.facing=Math.sign(dx);

  const speed=u.pack?.horde?type.speed*hordeSpeed(u.pack):
    (u.tactic==='fight'?type.fightSpeed:type.speed)*
    (assault?regroup.bonus*formationSpeed(u.pack):1);
  const nx=dx/(d||1),ny=dy/(d||1);
  const contact=u.radius+(u.assaultTarget.radius||30)+3;
  if(!u.pack?.horde&&u.pack?.formation==='crowd'&&u!==u.pack.bearer&&d>contact+30){
    driftInCrowd(u,u.pack.bearer,dt);
    if(Math.abs(dx)>3)u.facing=Math.sign(dx);
  }

  if(assault&&!u.pack.engaged&&u.slot){
    const fx=u.slot.x-u.x,fy=u.slot.y-u.y,fd=Math.hypot(fx,fy);
    u.holding=fd<.01;
    const fraction=Math.min(1,u.slot.step/(fd||1));
    u.x+=fx*fraction;u.y+=fy*fraction;
    return;
  }

  // At point-blank range all fighters attack the nearest living target,
  // including a supplied allied target, without stopping short.
  if(d<=contact+Math.max(0,type.reach-10))return;
  let vx=nx,vy=ny;
  if(u.pack?.horde){
    const x=u.pack.center.x-u.x,y=u.pack.center.y-u.y;
    const gap=Math.hypot(x,y);
    if(gap>165){
      const pull=Math.min(1.5,(gap-165)/125)/gap;
      vx+=x*pull;vy+=y*pull;
    }
  }
  if(!assault&&u.type.formation==='swarm'){
    u.phase+=dt*u.turnRate;
    const space=Math.min(.68,Math.max(0,(d-contact)/125));
    const drift=(.14*Math.sin(u.phase)+.08*Math.sin(u.phase*.43))*space;
    vx-=ny*drift;vy+=nx*drift;
    for(const other of fighters){
      if(other===u||!other.hp)continue;
      const x=u.x-other.x,y=u.y-other.y,r2=x*x+y*y;
      if(r2>=130*130||r2===0)continue;
      const gap=Math.sqrt(r2),force=space*1.9*(1-gap/130)**2/gap;
      vx+=x*force;vy+=y*force;
    }
  }
  const step=Math.min(speed*u.pace*dt,d-contact)/Math.max(1,Math.hypot(vx,vy));
  u.x+=vx*step;u.y+=vy*step;
}

function crowdCenter(u){
  if(u.pack?.horde)return null;
  return u.column?.bearer??u.pack?.bearer;
}

function separateBodies(fighters,hero,dt,targets){
  const solid=targets.filter(t=>t.solid);
  // Repeat after wall and crowd constraints so a push cannot pile up the next row.
  const passes=4,step=dt/passes;
  for(let pass=0;pass<passes;pass++){
    for(let i=0;i<fighters.length;i++){
      const u=fighters[i];
      for(let j=i+1;j<fighters.length;j++){
        const v=fighters[j],shove=pushSkeletonRects(u,v,step);
        if(!shove)continue;
        const {x,y}=shove;
        const fixedU=crowdCenter(u)===u,fixedV=crowdCenter(v)===v;
        const share=fixedU===fixedV ? .5 : fixedU ? 0 : 1;
        u.x-=x*share;u.y-=y*share;v.x+=x*(1-share);v.y+=y*(1-share);
      }
    }
    for(const u of fighters){
      const target=u.assaultTarget?.hp?u.assaultTarget:hero;
      for(const ally of solid){
        if(ally===target)continue;
        const x=u.x-ally.x,y=u.y-ally.y,gap=u.radius+ally.radius+3;
        if(x*x+y*y>=gap*gap)continue;
        const distance=Math.hypot(x,y),push=softPush(gap-distance,step);
        u.x+=push*(distance?x/distance:1);
        u.y+=push*(distance?y/distance:0);
      }
      const dx=u.x-target.x,dy=u.y-target.y,d=Math.hypot(dx,dy);
      const contact=u.radius+(target.radius||30)+3;
      if(d<contact){
        const push=softPush(contact-d,step);
        u.x+=(d?dx/d:1)*push;
        u.y+=(d?dy/d:0)*push;
        // Slide along the wall when the hero presses a skeleton against it.
        const r=Math.hypot(u.x,u.y);
        if(r>arena.radius-u.radius){
          const side=target.x*dy-target.y*dx>=0?1:-1;
          const slide=side*Math.min(push,r-arena.radius+u.radius)/r;
          const x=u.x;
          u.x-=u.y*slide;u.y+=x*slide;
        }
      }
      // Slide along the rim when a direct chase or sidestep points into it.
      const r=Math.hypot(u.x,u.y),limit=arena.radius-u.radius;
      if(r>limit&&pass===0&&u.duel&&!u.lunge&&u.duel.back<=0){
        const cross=u.x*target.y-u.y*target.x;
        const side=Math.abs(cross)>1?Math.sign(cross):u.duel.side;
        const slide=side*Math.min(r-limit,u.type.speed*dt)/r;
        const x=u.x;
        u.x-=u.y*slide;u.y+=x*slide;
      }
      arena.confine(u);
    }
    for(const u of fighters){
      const center=crowdCenter(u);
      if(!center||center===u)continue;
      const dx=u.x-center.x,dy=u.y-center.y,d=Math.hypot(dx,dy);
      if(d>crowd.range){
        u.x=center.x+dx*crowd.range/d;
        u.y=center.y+dy*crowd.range/d;
      }
    }
  }
}

// Process each hit before removing dead units, identically in both modes.
function updateCombatFeedback(dt,hero,fighters,bones,damageNumbers,onKill,collectBones,loot){
  bones.update(dt,hero,collectBones);
  updateDamageNumbers(damageNumbers,dt);
  for(let i=fighters.length-1;i>=0;i--){
    const u=fighters[i];
    recordDamageNumbers(u,damageNumbers);
    u.hurtFlash=Math.max(0,u.hurtFlash-dt);
    u.hpReveal=Math.max(0,u.hpReveal-dt);
    if(u.boneHits?.length){
      for(const dir of u.boneHits){
        bones.scatter(u.x,u.y,dir);
      }
      u.boneHits.length=0;
    }
    if(!u.hp){
      loot?.drop(u,hero);
      onKill?.();
      if(!u.training){
        nearbyLoss(u,fighters);
        boneCurrency.addDrop(u.x,u.y+20);
      }
      bones.collapse(u.x,u.y);
      fighters.splice(i,1);
    }
  }
}

const recruits=[
  {role:'brave',chance:(round,squad)=>squad.braves<braveLimit(round)?.03:0,
    equip(u,squad){squad.braves++;u.type=brave}},
  {role:'archer',chance:archerChance,equip(u){equipArcher(u)}},
  {role:'veteran',chance:(_round,squad)=>squad.hasVeteran?0:.04,
    equip(u,squad){squad.hasVeteran=true;u.type=veteran}}
];
export function createBattle(houses,onKill){
  const loot=createArenaLoot();
  const mustering=new Set();
  let armies=[];
  const arrows=[];
  const squads=[],fighters=[],damageNumbers=[],bones=createBones();
  const gates=arena.gates.map(()=>0);
  const houseSpawner=createHouseSpawner(houses);
  const patrols=[];
  const walk=spectatorRoutes(houses);
  const callers=createCallers(pos=>makeFighter(agitator,pos,{state:'walk'}));
  const rounds=createRounds();
  let elapsed=0,rally=null;
  const cleared=()=>rounds.cleared(fighters.length);
  function recruit(index,round=rounds.round){
    if(squads.some(s=>s.gateIndex===index))return;
    const roster=Array(waveSize(round)).fill(infantry);
    squads.push(makeSquad(index,roster));
  }
  function spawnTarget(){
    const priority=rounds.gate;
    const current=squads.filter(s=>s.recruited<s.members.length&&
      rounds.entryRound(s.gateIndex)===rounds.round);
    current.sort((a,b)=>(a.gateIndex===priority?-1:0)-(b.gateIndex===priority?-1:0)||
      a.recruited/a.members.length-b.recruited/b.members.length);
    if(current.length)return {squad:current[0],round:rounds.round};
    const gate=rounds.nextGate;
    const reserve=squads.find(s=>s.gateIndex===gate&&s.recruited<s.members.length);
    return reserve?{squad:reserve,round:rounds.round+1}:{round:rounds.round};
  }
  function spawnFrom(home,{squad,round},patrol=null){
    if(!squad){
      if(patrols.length>=48||Math.random()<.65)return;
      const u=makeFighter(infantry,home.door,{state:'walk'});
      const busy=patrols.length>32&&Math.random()>.15;
      Object.assign(u,walk(home,busy),{home,next:1,speed:u.type.speed*u.pace*(busy?2:1.5)});
      u.path=streetLane(u.path);
      patrols.push(u);
      return;
    }
    if(squad.recruited>=squad.members.length)return;
    const slot=squad.recruited++,u=patrol??squad.members[slot];
    const position={x:u.x,y:u.y};
    squad.members[slot]=u;
    for(const promotion of recruits){
      if(!houses.some(h=>h.role===promotion.role)||Math.random()>=promotion.chance(round,squad))continue;
      promotion.equip(u,squad);
      break;
    }
    setDeparture(u,home,squad.gateIndex,squad.spots[slot]);
    if(patrol){
      Object.assign(u,position);
      u.path=[position,...u.path.slice(Math.min(u.next,u.path.length-1))];
    }
    prepareSkeleton(u,round);
  }
  function entryReady(squad){
    return squad.members.length>=gateThreshold(rounds.round)&&
      squad.members.every(u=>u.state==='waiting');
  }
  function update(dt,hero,allies=[],collectBones=false){
    const targets=[hero,...allies].filter(target=>target&&target.hp>0);
    const roundCleared=cleared();
    const priority=rounds.gate;
    const reserve=rounds.nextGate;
    elapsed+=dt;
    callers.update(dt,patrols,fighters.length>0);
    if(priority!==null){
      for(let i=0;i<gates.length;i++){
        const index=(priority+i)%gates.length;
        if(rounds.entryRound(index)===rounds.round)recruit(index);
      }
    }
    if(reserve!==null){
      recruit(reserve,rounds.round+1);
    }
    for(let i=patrols.length-1;i>=0;i--){
      const u=patrols[i];
      if(!roundCleared&&u.next<u.join){
        const squad=squads.find(s=>s.gateIndex===u.home.gateIndex&&s.recruited<s.members.length);
        if(squad){
          spawnFrom(u.home,{squad,round:squad.gateIndex===reserve?rounds.round+1:rounds.round},u);
          patrols.splice(i,1);
          continue;
        }
      }
      const oldX=u.x;
      if(advanceGuide(u,dt))patrols.splice(i,1);
      if(!u.holding&&Math.abs(u.x-oldX)>.01)u.facing=Math.sign(u.x-oldX);
    }
    // The shop/intermission stops new house rolls, but existing street squads keep moving.
    if(!roundCleared){
      houseSpawner.update(dt,()=>spawnTarget(),(home,target)=>spawnFrom(home,target));
    }
    gates.fill(0);
    for(let j=squads.length-1;j>=0;j--){
      const squad=squads[j];
      const active=squad.gateIndex===priority;
      for(const u of squad.members){
        const oldX=u.x;
        if(u.state==='street'&&march(u,squad,dt))u.state='waiting';
        if(u.state==='entering')approachGate(u,squad,dt);
        if(Math.abs(u.x-oldX)>.01)u.facing=Math.sign(u.x-oldX);
      }
      if(active&&squad.ready===null&&(!fighters.length||fighters.length+squad.members.length<=80)&&entryReady(squad)){
        const army=armiesEnabled&&musterGate(squad,rounds.totalWave);
        if(army)mustering.add(army);
        squad.ready=0;
        for(const u of squad.members)u.state='entering';
      }
      if(squad.members.some(u=>u.state==='entering'&&u.x*squad.nx+u.y*squad.ny<=arena.radius+165)){
        if(!squad.opened){
          const gate=arena.gates[squad.gateIndex];
          sfx.gate(gate.x,gate.y,hero);
          squad.opened=true;
        }
        gates[squad.gateIndex]=1;
      }
    }
    separateOutside(squads,fighters,elapsed,dt,[...patrols,...callers.people]);
    for(const u of patrols)watchTraffic(u,dt);
    for(let j=squads.length-1;j>=0;j--){
      if(squads[j].gateIndex===priority&&squads[j].members.every(u=>u.state==='combat')){
        gates[priority]=0;
        squads.splice(j,1);
        rounds.finishEntry();
        break;
      }
    }
    if(rounds.gate===null&&fighters.length)finishFrightened(fighters);
    updateCombatFeedback(dt,hero,fighters,bones,damageNumbers,onKill,collectBones,loot);
    loot.update(dt);
    for(const u of fighters){
      if(u.type.weapon==='bow')senseHero(u,hero);
      checkFear(u);
      u.fearMeter.tick(dt);
    }
    for(const army of mustering){
      if(finishMuster(army,targets))mustering.delete(army);
    }
    updateColumns(fighters,targets,dt);
    rally=updateRally(rally,fighters,hero,elapsed,targets);
    const packs=updatePacks(fighters,targets,dt);
    armies=updateLines(fighters,packs,targets,dt);
    for(const pack of packs)planAssault(pack,targets,dt);
    for(const army of armies)cornerPost(army);
    for(const u of fighters){
      updateTactic(u,hero,fighters,dt,targets);
    }
    const incoming=new Map();
    separateBodies(fighters,hero,dt,targets);
    for(const u of fighters)trackSpeed(u,dt);
    for(const u of patrols)trackSpeed(u,dt);
    for(const u of callers.people)trackSpeed(u,dt);
    for(const s of squads)for(const u of s.members)if(u.state!=='combat'&&u.state!=='recruiting')trackSpeed(u,dt);
    if(cleared())arrows.length=0;
    flyArrows(arrows,dt,targets,incoming);
    for(const u of fighters){
      if(u.type.weapon==='bow'){
        shootArrow(u,dt,arrows);
        continue;
      }
      const target=u.assaultTarget?.hp?u.assaultTarget:hero;
      const dx=u.x-target.x,dy=u.y-target.y,d=Math.hypot(dx,dy);
      const reach=u.radius+(target.radius||30)+3+u.type.reach;
      u.inReach=d<=reach;
      if(u.lungeHit){
        const victim=u.lungeHit;
        u.lungeHit=null;
        u.lastStrike=elapsed;
        incoming.set(victim,(incoming.get(victim)||0)+u.type.damage);
      }else if((!u.pack||u.pack.engaged)&&u.tactic==='fight'&&u.inReach){
        u.attackTimer-=dt;
        if(u.attackTimer<=0){
          u.attackTimer+=u.type.attackInterval*(.88+Math.random()*.24);
          u.lastStrike=elapsed;
          if(target.hp>0)incoming.set(target,(incoming.get(target)||0)+u.type.damage);
        }
      }else if(u.attackTimer<0)u.attackTimer=0;
    }
    // Every skeleton strikes on its own timer; simultaneous hits are added together per target.
    for(const [target,base] of incoming){
      const damage=skeletonDamage(base);
      if(typeof target.hurt==='function')target.hurt(damage);
      else if(typeof target.hit==='function')target.hit(damage);
      else if(Number.isFinite(target.hp))target.hp=Math.max(0,target.hp-damage);
    }
    sfx.updateBattle(dt,squads,fighters,hero);
  }
  function drawOutside(c,focus,halfWidth,halfHeight,stats){
    const visible=[];
    const banners=[];
    for(const u of patrols){
      if(Math.abs(u.x-focus.x)>halfWidth+100||Math.abs(u.y-focus.y)>halfHeight+100)continue;
      if(Math.hypot(u.x,u.y)<arena.radius+880)visible.push(u);
    }
    for(const s of squads)for(const u of s.members){
      if(u.state!=='recruiting'&&u.state!=='combat'){
        visible.push(u);
        if(u.army?.bearer===u||u.army?.line.bearer===u)banners.push(u);
      }
    }
    visible.push(...callers.people);
    for(const u of visible)drawFormationGroundMark(c,u,elapsed);
    for(const u of visible)drawSkeleton(c,u,elapsed);
    for(const u of banners)drawPackBanner(c,u,elapsed);
    if(stats)drawSkeletonStats(c,visible,focus.scale,stats);
    callers.drawCall(c,focus,halfWidth,halfHeight);
  }
  function draw(c,scale=1){
    c.save();
    bones.drawGround(c);
    for(const u of fighters)if(u.lunge){
      const dash=u.lunge;
      c.save();c.translate(u.x,u.y);c.rotate(Math.atan2(dash.y,dash.x));
      if(dash.charge>0){
        const progress=1-dash.charge/lungeRules.charge;
        c.fillStyle='#ed42262e';c.fillRect(0,-15,dash.left,30);
        for(let x=36;x<dash.left-12;x+=30){
          c.fillStyle=x<dash.left*progress?'#ffd58b':'#fd644995';
          for(let i=0;i<4;i++)for(const side of [-1,1])c.fillRect(x-i*4,side*i*4-2,5,5);
        }
      }else{
        for(let i=-2;i<=2;i++){
          const len=92-14*Math.abs(i)+12*Math.sin(elapsed*47+i);
          c.fillStyle=i===0?'#ffeac1':'#ff803ea8';
          c.fillRect(-len,i*10,len,4);
          c.fillStyle='#e34832aa';c.fillRect(-len-16,i*10,9,4);
        }
      }
      c.restore();
    }
    for(const u of fighters)if(u.type.agitator&&crowdCenter(u)===u){
      c.save();
      c.beginPath();c.arc(0,0,arena.radius,0,TAU);c.clip();
      c.beginPath();c.arc(u.x,u.y,crowd.range,0,TAU);
      c.fillStyle='#a15bff0c';c.fill();
      c.setLineDash([12,16]);c.strokeStyle='#cc94ff70';c.lineWidth=3;c.stroke();
      c.restore();
    }
    if(rally)drawRallyWaves(c,rally,elapsed);
    for(const u of fighters)drawFormationGroundMark(c,u,elapsed);
    for(const u of fighters)drawSkeleton(c,u,elapsed);
    for(const arrow of arrows)drawArrow(c,arrow);
    if(rally)drawRallyIcon(c,rally,elapsed);
    for(const u of fighters)if(u.equip>0)drawDelivery(c,u);
    c.globalAlpha=1;
    bones.drawFlying(c);
    for(const number of damageNumbers)drawDamageNumber(c,number,scale);
    drawPackBanners(c,fighters,elapsed);
    c.save();
    c.font='bold 34px monospace';c.textAlign='center';c.lineWidth=6;
    c.strokeStyle='#451708';c.fillStyle='#ffdb74';
    for(const u of fighters)if(u.line?.warning){
      const y=u.y-91+3*Math.sin(elapsed*20);
      c.strokeText('!',u.x,y);c.fillText('!',u.x,y);
    }
    c.restore();
    c.imageSmoothingEnabled=false;
    for(const u of fighters)if(u.column&&u.type.agitator){
      const label=`${u.column.members.length}/${u.column.goal}`;
      c.font=`bold ${Math.max(19,14/scale)}px monospace`;
      c.textAlign='center';c.lineWidth=4/scale;c.lineJoin='round';
      c.strokeStyle='#1c102d';c.fillStyle='#e5beff';
      c.strokeText(label,u.x,u.y-105);c.fillText(label,u.x,u.y-105);
    }
    for(const u of fighters)if(u.duel){
      c.save();
      c.translate(u.x,u.y-83+Math.sin(elapsed*5+u.phase)*2);
      const pixel=Math.max(3,1.55/scale);
      c.scale(pixel,pixel);
      if(combatIcon.naturalWidth)c.drawImage(combatIcon,-7,-7,14,14);
      else for(const side of [-1,1]){
        c.save();c.rotate(side*Math.PI/4);
        c.fillStyle='#160f1b';c.fillRect(-2,-7,4,14);c.fillRect(-4,2,8,3);
        c.fillStyle=u.lunge?'#ff6439':'#c6d7e9';c.fillRect(-1,-6,2,9);
        c.fillStyle='#fff6da';c.fillRect(-1,-6,1,8);
        c.fillStyle='#ffc257';c.fillRect(-3,3,6,1);c.fillRect(-1,5,2,2);
        c.restore();
      }
      c.restore();
    }else if(u.tactic==='retreat'){
      const size=Math.max(46,24/scale);
      const offset=u.hpReveal>0?-u.hitSign*size:0;
      c.save();
      c.translate(u.x+offset,u.y-62-size*.4+Math.sin(elapsed*5+u.phase)*3);
      c.rotate(-.45);
      c.drawImage(brokenBone,-size/2,-size*.275,size,size*.55);
      c.restore();
    }else if(u.fear){
      drawFearMark(c,u,scale,elapsed);
    }
    c.restore();
  }
  return {update,draw,drawOutside,fighters,squads,patrols,gates,loot,get mainGate(){return rounds.gate},
    get armies(){return [...mustering,...armies]},
    get round(){return rounds.round},
    get wave(){return rounds.wave},
    get cleared(){return cleared()},
    get spawnChance(){return houseSpawnChance(rounds.round)},
    get nextWaveReady(){return cleared()},
    continueWaves(){
      if(!cleared())return;
      rounds.next(0);
    }
  };
}

function trackSpeed(u,dt){
  u.currentSpeed=dt&&u.previousX!=null?Math.hypot(u.x-u.previousX,u.y-u.previousY)/dt:0;
  u.previousX=u.x;u.previousY=u.y;
}

const practiceLimit=30,practiceSpawnDelay=.72,practiceRing=arena.radius-310;
function createPracticePack(count,angle,direction,commander){
  const members=Array.from({length:count},(_,i)=>makeFighter(i?infantry:commander,{x:0,y:0},
    {tactic:'march',enteredAt:0,training:true}));
  const pack=formRectangle(members,members[0]);
  Object.assign(pack,{angle,direction,line:members,waiting:false});
  for(const u of members)applyFormationStats(u);
  placePracticePack(pack,0);
  return pack;
}

function placePracticePack(pack,dt){
  const speed=pack.leader.type.speed*regroup.bonus*formationSpeed(pack,true)*Math.min(...pack.line.map(u=>u.pace));
  pack.angle=(pack.angle+pack.direction*speed*dt/practiceRing+TAU)%TAU;
  const a=pack.angle,cx=Math.cos(a)*practiceRing,cy=Math.sin(a)*practiceRing;
  const radialX=Math.cos(a),radialY=Math.sin(a);
  const tangentX=-Math.sin(a)*pack.direction,tangentY=Math.cos(a)*pack.direction;
  const rows=formationRows(pack.capacity);
  for(const u of pack.line){
    const {across,back}=patrolPlace(pack.places.get(u),dt);
    const depth=(rows-1)*20-back*40/56;
    u.x=cx+radialX*across*38/52+tangentX*depth;
    u.y=cy+radialY*across*38/52+tangentY*depth;
    u.facing=Math.abs(tangentX)>.05?Math.sign(tangentX):u.facing;
    u.tactic='march';u.holding=false;u.inReach=false;
  }
}

export function createPracticeBattle(onKill){
  const fighters=[],damageNumbers=[],bones=createBones();
  let packs=[createPracticePack(20,0,1,veteran),createPracticePack(rectangle.min,Math.PI,-1,brave)];
  for(const pack of packs)fighters.push(...pack.members);
  let elapsed=0,spawnTimer=0;
  function spawnSolo(hero){
    let best=null,bestClearance=-Infinity;
    for(let attempt=0;attempt<36;attempt++){
      const angle=Math.random()*TAU;
      const radius=arena.radius*(.42+Math.random()*.5);
      const point={x:Math.cos(angle)*radius,y:Math.sin(angle)*radius};
      const heroGap=Math.hypot(point.x-hero.x,point.y-hero.y);
      if(heroGap<hero.radius+180)continue;
      let clearance=heroGap;
      for(const other of fighters)if(other.hp){
        clearance=Math.min(clearance,Math.hypot(point.x-other.x,point.y-other.y));
      }
      if(clearance>bestClearance){best=point;bestClearance=clearance}
      if(clearance>100)break;
    }
    if(!best){
      const angle=Math.atan2(hero.y,hero.x)+Math.PI;
      const radius=arena.radius-140;
      best={x:Math.cos(angle)*radius,y:Math.sin(angle)*radius};
    }
    const u=makeFighter(infantry,best,{state:'combat',tactic:'idle',enteredAt:elapsed,training:true});
    u.practiceSolo=true;
    u.holding=true;
    fighters.push(u);
  }
  function update(dt,hero){
    elapsed+=dt;
    const solos=fighters.reduce((n,u)=>n+(u.practiceSolo&&u.hp>0?1:0),0);
    if(solos<practiceLimit){
      spawnTimer-=dt;
      while(spawnTimer<=0&&fighters.filter(u=>u.practiceSolo&&u.hp>0).length<practiceLimit){
        spawnSolo(hero);
        spawnTimer+=practiceSpawnDelay;
      }
    }else spawnTimer=practiceSpawnDelay;
    updateCombatFeedback(dt,hero,fighters,bones,damageNumbers,onKill);
    packs=[...updatePacks(fighters)];
    for(const pack of packs)placePracticePack(pack,dt);
    for(const u of fighters)trackSpeed(u,dt);
  }
  function draw(c,scale=1){
    c.save();
    bones.drawGround(c);
    for(const u of fighters)drawFormationGroundMark(c,u,elapsed);
    for(const u of fighters)drawSkeleton(c,u,elapsed);
    drawPackBanners(c,fighters,elapsed);
    c.globalAlpha=1;
    bones.drawFlying(c);
    for(const number of damageNumbers)drawDamageNumber(c,number,scale);
    c.restore();
  }
  return {update,draw,fighters,squads:[],gates:arena.gates.map(()=>0),get packs(){return packs},
    get soloCount(){return fighters.reduce((n,u)=>n+(u.practiceSolo&&u.hp>0?1:0),0)}};
}
