import test from 'node:test';
import assert from 'node:assert/strict';
import {MotionArcadeGame} from '../src/games/motion-arcade.js';
test('all fourteen touch-controlled arcade rule sets initialize',()=>{for(let i=0;i<14;i++){const g=new MotionArcadeGame({gameIndex:i,random:()=>.5});const s=g.start(100);assert.equal(s.gameIndex,i);assert.equal(s.active,true);assert.ok(s.target);assert.equal(g.finish().active,false)}});
test('invalid game indexes are rejected',()=>assert.throws(()=>new MotionArcadeGame({gameIndex:14}),/Unsupported motion game/));
test('tap inside target scores and spawns the next target',()=>{const g=new MotionArcadeGame({gameIndex:0,random:()=>.5});g.start(100);const old=g.snapshot().target;const result=g.hit({x:old.x,y:old.y},200);assert.equal(result.type,'hit');assert.ok(g.score>0);assert.notEqual(g.target.createdAt,old.createdAt)});
test('tap outside target does not score',()=>{const g=new MotionArcadeGame({gameIndex:9});g.start(100);assert.equal(g.hit({x:0,y:0},200),null);assert.equal(g.score,0)});
test('expired target records a miss and resets combo',()=>{const g=new MotionArcadeGame({gameIndex:10,random:()=>.5});g.start(100);const t=g.target;g.hit(t,200);const event=g.update(g.target.expiresAt+1);assert.equal(event.type,'miss');assert.equal(g.misses,1);assert.equal(g.streak,0)});
test('AI scores according to difficulty using the same touch target rules',()=>{const g=new MotionArcadeGame({gameIndex:1,random:()=>0});g.start(100);assert.equal(g.updateAI(200,'hard').type,'hit');assert.ok(g.score>0)});
