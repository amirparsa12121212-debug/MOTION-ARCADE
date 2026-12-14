import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxingGame } from '../src/games/boxing-game.js';

function pose(wristX=.5){
  const landmarks=Array.from({length:33},()=>({x:.5,y:.5,visibility:1}));
  landmarks[11]={x:.5,y:.5,visibility:1};
  landmarks[12]={x:.45,y:.5,visibility:1};
  landmarks[15]={x:wristX,y:.35,visibility:1};
  landmarks[16]={x:.45,y:.35,visibility:1};
  landmarks[27]={x:.55,y:.9,visibility:1};
  landmarks[28]={x:.45,y:.9,visibility:1};
  return landmarks;
}

test('solo boxing scores a detected punch on the bag',()=>{
  const game=new BoxingGame({mode:'solo',random:()=>.99});
  game.update(pose(.5),null,0);
  const state=game.update(pose(.2),null,100);
  assert.equal(state.hits[0],1);
  assert.ok(state.score[0]>0);
});

test('AI boxing applies player hits and opponent counters',()=>{
  const game=new BoxingGame({mode:'ai',difficulty:'normal',random:()=>.99});
  game.update(pose(.5),null,0);
  const state=game.update(pose(.2),null,1500);
  assert.equal(state.hits[0],1);
  assert.ok(state.health[1]<100);
  assert.ok(state.health[0]<100);
});

test('two-player boxing tracks both fighters independently',()=>{
  const game=new BoxingGame({mode:'duo',random:()=>.99});
  game.update(pose(.5),pose(.5),0);
  const state=game.update(pose(.2),pose(.8),100);
  assert.equal(state.hits[0],1);
  assert.equal(state.hits[1],1);
  assert.ok(state.health[0]<100);
  assert.ok(state.health[1]<100);
});
