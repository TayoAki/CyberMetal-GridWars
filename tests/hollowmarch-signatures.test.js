import test from 'node:test';import assert from 'node:assert/strict';
import {SlotBattle} from '../src/hollowmarch/battle.js';import {HEROES} from '../src/hollowmarch/roster.js';import {heroAction,STYLES} from '../src/hollowmarch/heroActions.js';
function signature(id){const hero=HEROES.find(h=>h.id===id),b=new SlotBattle({hero});b.phase='fight';b.player.col=3;b.player.row=1;b.player.hp=200;const target=b.livingEnemies()[0];target.guardTimer=0;target.guard=null;target.hp=target.maxHp=1000;b.reels=[0,0,0];b.settle();return {b,target,action:()=>{for(const frame of heroAction(b,target,b.controller.chips[0])){/* advance just this action */}}};}
test('all 12 heroes have distinct signature identities',()=>assert.equal(new Set(Object.values(STYLES).map(s=>s.signature)).size,12));
test('shield signature protects; assassin executes; frost and roots disable',()=>{
 const paladin=signature('brann');paladin.action();assert.ok(paladin.b.player.barrierHp>0);
 const assassin=signature('nyx');assassin.target.hp=300;assassin.action();assert.equal(assassin.target.alive,false);
 for(const id of ['iris','thorn']){const s=signature(id);s.action();assert.ok(s.target.stunTimer>=70);}
});
test('sentry persists, sunlight heals, and storm chains instead of sharing a blast',()=>{
 const sentry=signature('rook');sentry.action();assert.equal(sentry.b.sentry.remaining,240);assert.ok(sentry.b.sentry.damage>0);
 const sun=signature('lumen');sun.action();assert.ok(sun.b.player.hp>200);assert.ok(sun.b.player.barrierHp>0);
 const storm=signature('volt');storm.action();assert.ok(storm.b.heroEffects.filter(f=>f.kind==='lightning').length>=3);
});
