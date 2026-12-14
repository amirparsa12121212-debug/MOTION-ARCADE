import test from 'node:test';
import assert from 'node:assert/strict';
import {PenaltyKingGame} from '../src/games/penalty-king.js';

test('Penalty King starts a five-shot round',()=>{
  const game=new PenaltyKingGame({random:()=>0.99});
  const state=game.start(100);
  assert.equal(state.phase,'aiming');
  assert.equal(state.shotsRemaining,5);
});

test('a slow movement cannot trigger a penalty kick',()=>{
  const game=new PenaltyKingGame();
  game.start();
  assert.equal(game.registerKick({speed:0.2,now:20}),null);
  assert.equal(game.snapshot().shots,0);
});

test('solo mode scores a clean kick and advances to the next shot',()=>{
  const game=new PenaltyKingGame({mode:'solo'});
  game.start();
  game.setAim({x:0.2,y:0.25});
  const shot=game.registerKick({speed:1.2,now:500});
  assert.equal(shot.goal,true);
  assert.ok(shot.points>=100);
  assert.equal(game.snapshot().phase,'result');
  assert.equal(game.nextShot(),true);
  assert.equal(game.snapshot().phase,'aiming');
});

test('duo mode saves a shot when the real keeper covers its aim point',()=>{
  const game=new PenaltyKingGame({mode:'duo'});
  game.start();
  game.setAim({x:0.7,y:0.4});
  game.setKeeperPosition({x:0.71,y:0.41});
  const shot=game.registerKick({speed:1,now:700});
  assert.equal(shot.saved,true);
  assert.equal(game.snapshot().saves,1);
  assert.equal(game.snapshot().goals,0);
});

test('AI difficulty changes its shot-reading behavior',()=>{
  const sequence=(values)=>{let i=0;return ()=>values[i++]??0.99};
  const easy=new PenaltyKingGame({mode:'ai',difficulty:'easy',random:sequence([0.9,0.0,0.0])});
  const hard=new PenaltyKingGame({mode:'ai',difficulty:'hard',random:sequence([0.5,0.5,0.5])});
  easy.start(); easy.setAim({x:0.5,y:0.5});
  hard.start(); hard.setAim({x:0.5,y:0.5});
  assert.equal(easy.registerKick({speed:1,now:1}).saved,false);
  assert.equal(hard.registerKick({speed:1,now:1}).saved,true);
});

test('the round ends after the configured number of shots',()=>{
  const game=new PenaltyKingGame({mode:'solo',shotsPerRound:2});
  game.start();
  game.registerKick({speed:1,now:1});
  assert.equal(game.nextShot(),true);
  game.registerKick({speed:1,now:2});
  assert.equal(game.snapshot().phase,'finished');
  assert.equal(game.snapshot().shotsRemaining,0);
});
