import test from 'node:test';
import assert from 'node:assert/strict';
import {visible,orderPlayers,smoothLandmarks,handRaised,normalizedHandPosition,handPoints,pointInCircle,PlayerTracker} from '../src/core/pose-utils.js';

test('visibility rejects missing and low-confidence landmarks',()=>{assert.equal(visible(null),false);assert.equal(visible({x:0,y:0,visibility:.2}),false);assert.equal(visible({x:0,y:0,visibility:.9}),true)});
test('players are ordered from left to right',()=>{const p=x=>{const a=Array(25).fill(null);a[11]={x,y:.3,visibility:1};a[12]={x:x+.02,y:.3,visibility:1};return a};const xs=orderPlayers([p(.8),p(.2)]).map(v=>v.center.x);assert.ok(Math.abs(xs[0]-.21)<1e-9);assert.ok(Math.abs(xs[1]-.81)<1e-9)});
test('landmark smoothing reduces sudden movement',()=>{const old=[{x:0,y:0,visibility:1}],next=[{x:1,y:1,visibility:1}];assert.equal(smoothLandmarks(old,next,.25)[0].x,.25)});
test('raised hand is detected relative to nose',()=>{const a=Array(17).fill(null);a[0]={x:.5,y:.5,visibility:1};a[15]={x:.4,y:.2,visibility:1};assert.equal(handRaised(a),true)});
test('hand position averages visible wrists',()=>{const a=Array(17).fill(null);a[15]={x:.2,y:.4,visibility:1};a[16]={x:.6,y:.6,visibility:1};assert.deepEqual(normalizedHandPosition(a),{x:.4,y:.5})});
test('circle collision is bounded',()=>{assert.equal(pointInCircle({x:.5,y:.5},{x:.5,y:.5},.1),true);assert.equal(pointInCircle({x:.9,y:.9},{x:.5,y:.5},.1),false)});

test('individual visible wrists remain separately trackable',()=>{const a=Array(17).fill(null);a[15]={x:.2,y:.4,visibility:1};a[16]={x:.6,y:.6,visibility:1};assert.deepEqual(handPoints(a),[{x:.2,y:.4},{x:.6,y:.6}])});

test('player tracker preserves identities when two players cross',()=>{
  const pose=x=>{const a=Array(25).fill(null);a[11]={x:x-.01,y:.3,visibility:1};a[12]={x:x+.01,y:.3,visibility:1};return a};
  const tracker=new PlayerTracker();
  const first=tracker.update([pose(.2),pose(.8)],100);
  const leftId=first[0].id,rightId=first[1].id;
  tracker.update([pose(.25),pose(.75)],200);
  tracker.update([pose(.30),pose(.70)],300);
  tracker.update([pose(.35),pose(.65)],400);
  tracker.update([pose(.40),pose(.60)],500);
  tracker.update([pose(.45),pose(.55)],600);
  tracker.update([pose(.47),pose(.53)],700);
  tracker.update([pose(.58),pose(.42)],900);
  tracker.update([pose(.63),pose(.37)],1000);
  tracker.update([pose(.68),pose(.32)],1100);
  const crossed=tracker.update([pose(.75),pose(.25)],1200);
  assert.equal(crossed.find(p=>p.center.x>.7).id,leftId);
  assert.equal(crossed.find(p=>p.center.x<.3).id,rightId);
});

test('player tracker keeps an identity through a short detection dropout',()=>{
  const pose=x=>{const a=Array(25).fill(null);a[11]={x:x-.01,y:.3,visibility:1};a[12]={x:x+.01,y:.3,visibility:1};return a};
  const tracker=new PlayerTracker({graceMs:650});
  const first=tracker.update([pose(.25),pose(.75)],100);
  const leftId=first[0].id;
  tracker.update([pose(.75)],300);
  const returned=tracker.update([pose(.27),pose(.75)],500);
  assert.equal(returned.find(p=>p.center.x<.4).id,leftId);
});
