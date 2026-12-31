import test from 'node:test';
import assert from 'node:assert/strict';
import {teamMarkerColor} from '../src/art/citadel.js';

test('Ground team markers use distinct warm player, green ally and red enemy colors',()=>{
  assert.equal(teamMarkerColor('player').glow,'#f5cf64');
  assert.equal(teamMarkerColor('ally').glow,'#55d89a');
  assert.equal(teamMarkerColor('enemy').glow,'#ef5962');
  assert.notEqual(teamMarkerColor('player').glow,teamMarkerColor('ally').glow);
  assert.notEqual(teamMarkerColor('ally').glow,teamMarkerColor('enemy').glow);
});
