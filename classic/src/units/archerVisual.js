import {archerPose} from './skeletonArcher.js';
import {drawArrow} from '../weapons/visuals/arrow.js';

export function drawArcherBow(c,u){
  const {angle,grip,tip,nock,loaded}=archerPose(u);
  const half=43;
  c.rotate(angle);
  c.scale(1,u.facing);
  c.lineCap='round';c.lineJoin='round';
  function stroke(color,width){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  c.beginPath();c.moveTo(tip,-half);c.lineTo(nock,0);c.lineTo(tip,half);
  stroke('#f4e4bd',1.6);
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(grip,0);
    c.bezierCurveTo(grip+9,side*20,tip-3,side*29,tip,side*half);
    stroke('#1d1420',8);stroke('#ad6034',5);stroke('#f4c276',2);
    c.fillStyle='#ffe6ac';c.fillRect(tip-3,side*half-3,6,6);
  }
  c.fillStyle='#57242b';c.fillRect(grip-3,-8,6,16);
  if(loaded)drawArrow(c,{x:nock+22,y:8,angle:0});
}
