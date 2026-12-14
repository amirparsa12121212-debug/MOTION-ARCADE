import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxingGame} from '../src/games/boxing-game.js';
test('solo boxing uses punch buttons and scores hits',()=>{const g=new BoxingGame({mode:'solo'});const s=g.act(0,'punch-left',100);assert.equal(s.hits[0],1);assert.equal(s.score[0],10)});
test('guard button toggles defensive state',()=>{const g=new BoxingGame();assert.equal(g.act(0,'guard').guards[0],true);assert.equal(g.act(0,'guard').guards[0],false)});
test('AI boxing applies player damage and timed counterattacks',()=>{const g=new BoxingGame({mode:'ai',difficulty:'normal',random:()=>.99});const s=g.act(0,'punch-right',1500);assert.equal(s.hits[0],1);assert.ok(s.health[1]<100);assert.ok(s.health[0]<100)});
test('two-player boxing keeps each player controls independent',()=>{const g=new BoxingGame({mode:'duo'});g.act(0,'punch-left',100);const s=g.act(1,'punch-right',200);assert.equal(s.hits[0],1);assert.equal(s.hits[1],1);assert.ok(s.health[0]<100);assert.ok(s.health[1]<100)});
