import test from 'node:test';
import assert from 'node:assert/strict';
import { MotionArcadeGame } from '../src/games/motion-arcade.js';

const pose=(screenPoint={},extra={})=>{
  const p=Array(33).fill(null);
  const put=(index,screen,visibility=1)=>{if(screen)p[index]={x:1-screen.x,y:screen.y,visibility}};
  put(0,{x:.5,y:.25});
  put(11,{x:.42,y:.4});put(12,{x:.58,y:.4});
  put(23,{x:.44,y:.62});put(24,{x:.56,y:.62});
  put(15,screenPoint.leftWrist??null);put(16,screenPoint.rightWrist??null);
  put(27,screenPoint.leftFoot??null);put(28,screenPoint.rightFoot??null);
  Object.entries(extra).forEach(([key,value])=>put(Number(key),value));
  return p;
};

test('all fourteen core game rule sets initialize with independent sessions',()=>{
  for(let gameIndex=0;gameIndex<14;gameIndex++){
    const game=new MotionArcadeGame({gameIndex,random:()=>.5});
    const started=game.start(1000);
    assert.equal(started.gameIndex,gameIndex);
    assert.equal(started.active,true);
    assert.ok(started.target);
    assert.equal(game.finish().active,false);
  }
});

test('unsupported game indexes are rejected',()=>{
  assert.throws(()=>new MotionArcadeGame({gameIndex:14}),/Unsupported motion game/);
});

test('goalkeeper game saves a ball when a wrist reaches its target',()=>{
  const game=new MotionArcadeGame({gameIndex:1,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  const event=game.update(pose({leftWrist:{x:target.x,y:target.y}}),1100);
  assert.equal(event.type,'hit');
  assert.equal(game.snapshot().hits,1);
});

test('football game scores a directional foot strike into the goal lane',()=>{
  const game=new MotionArcadeGame({gameIndex:0,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  game.update(pose({leftFoot:{x:target.x-.12,y:target.y}}),1000);
  const event=game.update(pose({leftFoot:{x:target.x,y:target.y}}),1100);
  assert.equal(event.type,'hit');
  assert.equal(game.snapshot().score>0,true);
});

test('expired targets count as misses and reset the streak',()=>{
  const game=new MotionArcadeGame({gameIndex:10,random:()=>.5});
  game.start(1000);
  const event=game.update(pose(),3000);
  assert.equal(event.type,'miss');
  assert.equal(game.snapshot().misses,1);
  assert.equal(game.snapshot().streak,0);
});

test('AI opponent owns an independent target and scores through the motion rules session',()=>{
  const game=new MotionArcadeGame({gameIndex:0,random:()=>0.99});
  game.start(1000);
  const firstTarget={...game.snapshot().target};
  assert.equal(game.updateAI(1100,'normal'),null);
  const event=game.updateAI(2000,'normal');
  assert.equal(event.type,'hit');
  assert.equal(game.snapshot().hits,1);
  assert.notDeepEqual(game.snapshot().target,firstTarget);
});

test('AI difficulty controls its reaction interval',()=>{
  const easy=new MotionArcadeGame({gameIndex:10,random:()=>0.99});
  const hard=new MotionArcadeGame({gameIndex:10,random:()=>0.99});
  easy.start(1000);hard.start(1000);
  assert.equal(easy.updateAI(1600,'easy'),null);
  assert.equal(hard.updateAI(1600,'hard').type,'hit');
});
