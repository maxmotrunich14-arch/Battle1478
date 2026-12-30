import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from '../src/duel.js';
import {stepTrainingBot} from '../src/trainingBot.js';

test('Training bot patrols all four directions but stays near the arena centre',()=>{
  const bot=spawn(1,'Копия');
  bot.x=-350;bot.y=-350;
  let minX=bot.x,maxX=bot.x,minY=bot.y,maxY=bot.y;
  for(let tick=0;tick<60*30;tick++){
    stepTrainingBot(bot,1/30);
    minX=Math.min(minX,bot.x);maxX=Math.max(maxX,bot.x);
    minY=Math.min(minY,bot.y);maxY=Math.max(maxY,bot.y);
    assert.ok(Math.hypot(bot.x,bot.y)<510);
  }
  assert.ok(maxX-minX>680);
  assert.ok(maxY-minY>680);
});
