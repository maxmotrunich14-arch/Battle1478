import {sprite} from './pixels.js';
import './theme.css';

// Mirrored feathered arrows, a tattered pennant and an ivory skull.
const emblem=sprite(105,37,d=>{
  for(const sign of [-1,1]){
    const mark=(color,x,y,w=1,h=1)=>d(color,52+sign*x-(sign<0?w-1:0),y,w,h);
    for(let i=0;i<31;i++){
      const y=7+Math.floor(i*.48);
      mark('k',37-i,y,2,3);mark('o',37-i,y+1,2);
    }
    for(let i=0;i<7;i++){
      const y=4+Math.floor(i*.5);
      mark('r',39-i,y,2,6);mark('v',39-i,y,2,2);mark('b',39-i,y+3,2);
    }
    for(let i=0;i<7;i++){
      mark('a',18+i*4,17+i,22-i*2);
      mark(i<2?'v':'r',18+i*4,16+i,20-i*2);
      mark('o',19+i*4,16+i,2);
    }
    mark('o',18,14,30);mark('b',19,14,13);
    mark('b',49,13,2,3);mark('o',51,14,2);
    for(let i=0;i<15;i++){
      const top=4+Math.floor(i*.32);
      mark('k',i,top,1,33-i-top);
      mark('o',i,top+1,1,30-i-top);
      mark(i>11?'a':i<6?'r':'#612431',i,top+2,1,27-i-top);
    }
    for(let i=0;i<4;i++)mark('o',i*3,1+i,3,2);
    mark('b',10,6,2,2);
  }
  const rows=[
    '    kkkkkkk    ','  kkwwwwbwwkk  ',' kwwwwwbwwwwbk ',
    ' kwwwwwwwwwwbk ','kbwwwwwwwwwwbok','kbbwwwwwwwwbbok',
    'kobbkkkbkkkbbok',' kkkkkkbkkkkkk ',' kkkkkkbkkkkkk ',
    '  kobbkkkbbok  ','  kbbwwbwwbbk  ','   kkbbbbokk   ',
    '    kwkbkwk    ','    kbkokbk    ','     kkkkk     '
  ];
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!==' ')d(v,45+x,y+9)}));
});
const node=document.querySelector('#lobby h1,#edition-title');
if(node){
  const badge=document.createElement('canvas');
  badge.width=105;badge.height=37;
  emblem(badge.getContext('2d'),0,0,105,37);
  const image=document.createElement('img');
  image.alt='';image.className='arena-mark';image.src=badge.toDataURL();
  node.before(image);
}
