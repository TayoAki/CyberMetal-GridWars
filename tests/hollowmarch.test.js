import test from 'node:test';
import assert from 'node:assert/strict';
import { SlotBattle } from '../src/hollowmarch/battle.js';
import { HEROES } from '../src/hollowmarch/roster.js';
import { chipDef } from '../src/engine/chips/library.js';
const fight=b=>{for(let i=0;i<300&&b.phase!=='fight';i++)b.step();assert.equal(b.phase,'fight');};
test('12 heroes each own four valid fixed abilities',()=>{assert.equal(new Set(HEROES.map(h=>h.id)).size,12);for(const h of HEROES){assert.equal(h.abilities.length,4);for(const a of h.abilities)assert.ok(chipDef(a.key));}});
test('intro bypasses chip selection; spin cannot overlap or resolve while paused',()=>{const b=new SlotBattle();assert.equal(b.spin(),false);fight(b);assert.equal(b.custom.open,false);assert.ok(b.spin());assert.equal(b.spin(),false);b.paused=true;for(let i=0;i<100;i++)b.step();assert.equal(b.rollTimer,72);b.paused=false;for(let i=0;i<72;i++)b.step();assert.equal(b.rollTimer,0);assert.ok(b.cooldown>0);assert.equal(b.spin(),false);});
test('pairs and triples amplify actual queued chips',()=>{for(const [reels,mult] of [[[0,1,2],1],[[0,0,1],1.35],[[0,0,0],2]]){const b=new SlotBattle();b.reels=reels;b.settle();assert.equal(b.controller.chips[0].damage,Math.round(chipDef(b.hero.abilities[0].key).damage*mult));assert.equal(b.controller.chips.length,3);}});
test('hero and reel results replay deterministically',()=>{const run=()=>{const b=new SlotBattle({seed:87,stage:3});for(let i=0;i<3000&&!b.done;i++){b.spin();b.step();b.drainEvents();}return [b.phase,b.player.hp,b.reels,b.rolls,b.livingEnemies().map(e=>[e.hp,e.col,e.row])];};assert.deepEqual(run(),run());});
test('all 144 hero/encounter combinations terminate without manual movement or chip selection',()=>{for(const hero of HEROES)for(let stage=0;stage<12;stage++){const b=new SlotBattle({hero,stage,seed:7331+stage*29});for(let i=0;i<18000&&!b.done;i++){b.spin();b.step();b.drainEvents();assert.notEqual(b.phase,'custom');}assert.ok(b.done,`${hero.id} stage ${stage} stalled`);assert.ok(Number.isFinite(b.player.hp));assert.equal(b.tier,1+Math.floor(stage/4));}});

test('every hero walks to multiple real panels and never fires the shared buster',()=>{
 for(const hero of HEROES){const b=new SlotBattle({hero});const panels=new Set();let busters=0;
  for(let i=0;i<1000&&!b.done;i++){b.step();panels.add(`${b.player.col},${b.player.row}`);busters+=b.drainEvents().filter(e=>e.fx==='buster').length;}
  assert.ok(panels.size>=3,`${hero.id} stood still`);assert.equal(busters,0);
  if(['torren','brann','nyx','volt','mira'].includes(hero.id))assert.ok([...panels].some(s=>Number(s[0])>=3),`${hero.id} never approached enemies`);
 }
});
test('movement respects blocked and occupied terrain even across the center line',()=>{
 const b=new SlotBattle();b.field.setType(3,1,'broken');assert.equal(b.canEnter(b.player,3,1),false);
 assert.equal(b.canEnter(b.player,4,1),false);assert.equal(b.canEnter(b.player,3,2),true);
 assert.equal(b.canEnter(b.player,6,1),false);
});
