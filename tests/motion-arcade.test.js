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
  const game=new MotionArcadeGame({gameIndex:0,random:()=>0.5});
  game.start(1000);
  const firstTarget={...game.snapshot().target};
  assert.equal(game.updateAI(1100,'normal'),null);
  const event=game.updateAI(2000,'normal');
  assert.equal(event.type,'hit');
  assert.equal(game.snapshot().hits,1);
  assert.notDeepEqual(game.snapshot().target,firstTarget);
});

test('AI difficulty controls its reaction interval',()=>{
  const easy=new MotionArcadeGame({gameIndex:10,random:()=>0.5});
  const hard=new MotionArcadeGame({gameIndex:10,random:()=>0.5});
  easy.start(1000);hard.start(1000);
  assert.equal(easy.updateAI(1600,'easy'),null);
  assert.equal(hard.updateAI(1600,'hard').type,'hit');
});


test('tennis requires a fast swing toward the alternating target lane',()=>{
  const game=new MotionArcadeGame({gameIndex:2,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  assert.equal(target.x,.72);
  game.update(pose({rightWrist:{x:.2,y:target.y}}),1000);
  const event=game.update(pose({rightWrist:{x:.72,y:target.y}}),1100);
  assert.equal(event.type,'hit');
});

test('archery rewards holding a stable two-hand aim on target',()=>{
  const game=new MotionArcadeGame({gameIndex:4,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  const aimed=pose({leftWrist:{x:target.x-.04,y:target.y},rightWrist:{x:target.x+.04,y:target.y}});
  assert.equal(game.update(aimed,1000),null);
  assert.equal(game.update(aimed,1700).type,'hit');
});

test('fruit slice requires a fast hand swipe through the target',()=>{
  const game=new MotionArcadeGame({gameIndex:9,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  game.update(pose({leftWrist:{x:.15,y:target.y}}),1000);
  assert.equal(game.update(pose({leftWrist:{x:target.x,y:target.y}}),1100).type,'hit');
});

test('basketball release is registered on an upward body movement with hands raised',()=>{
  const game=new MotionArcadeGame({gameIndex:6,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  const grounded=pose({leftWrist:{x:.45,y:.1},rightWrist:{x:.55,y:.1}});
  game.update(grounded,1000);
  const jump=pose({leftWrist:{x:.45,y:.1},rightWrist:{x:.55,y:.1}},{23:{x:.44,y:.58},24:{x:.56,y:.58}});
  assert.equal(game.update(jump,1100).type,'hit');
});


test('bowling needs a forward/downward release in the lane',()=>{
  const game=new MotionArcadeGame({gameIndex:5,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  game.update(pose({rightWrist:{x:target.x,y:target.y-.2}}),1000);
  assert.equal(game.update(pose({rightWrist:{x:target.x,y:target.y}}),1100).type,'hit');
});

test('volleyball needs an overhead spike rather than a stationary touch',()=>{
  const game=new MotionArcadeGame({gameIndex:7,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  const shoulders={"11":{x:.42,y:.5},"12":{x:.58,y:.5}};
  game.update(pose({leftWrist:{x:target.x,y:.58}},shoulders),1000);
  assert.equal(game.update(pose({leftWrist:{x:target.x,y:.38}},shoulders),1100).type,'hit');
});

test('obstacle run requires a lateral torso dodge into the safe lane',()=>{
  const game=new MotionArcadeGame({gameIndex:8,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  game.update(pose({},{"23":{x:.25,y:.62},"24":{x:.37,y:.62}}),1000);
  const event=game.update(pose({},{"23":{x:.44,y:.62},"24":{x:.56,y:.62}}),1100);
  assert.equal(event.type,'hit');
});

test('ball catch requires both hands to close around the ball',()=>{
  const game=new MotionArcadeGame({gameIndex:11,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  const event=game.update(pose({leftWrist:{x:target.x-.04,y:target.y},rightWrist:{x:target.x+.04,y:target.y}}),1100);
  assert.equal(event.type,'hit');
});

test('ping pong requires the active side hand to return the ball quickly',()=>{
  const game=new MotionArcadeGame({gameIndex:12,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  game.update(pose({rightWrist:{x:.2,y:target.y}}),1000);
  assert.equal(game.update(pose({rightWrist:{x:.72,y:target.y}}),1100).type,'hit');
});

test('target rush requires the hand assigned to the active target side',()=>{
  const game=new MotionArcadeGame({gameIndex:13,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  assert.equal(game.update(pose({rightWrist:{x:target.x,y:target.y}}),1100).type,'hit');
});

test('goalkeeper can save an incoming ball but a hand outside the target cannot score',()=>{
  const game=new MotionArcadeGame({gameIndex:1,random:()=>.5});
  game.start(1000);
  const target=game.snapshot().target;
  assert.equal(game.update(pose({leftWrist:{x:target.x+.4,y:target.y}}),1100),null);
  assert.equal(game.update(pose({leftWrist:{x:target.x,y:target.y}}),1200).type,'hit');
});
