import {archerPose} from './skeletonArcher.js';
import {drawArchery} from '../../../src/weapons/visuals/bow.js';

export function drawArcherBow(c,u){
  const {angle,grip,nock,loaded}=archerPose(u);
  c.rotate(angle);
  c.scale(1,u.facing);
  drawArchery(c,grip,nock,94,loaded);
}
