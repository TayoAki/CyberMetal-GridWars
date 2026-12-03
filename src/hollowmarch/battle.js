import { Battle } from '../engine/battle.js';
import { Rng } from '../engine/rng.js';
import { chipDef } from '../engine/chips/library.js';
import { AREAS } from '../game/data/areas.js';
import { HEROES, DISTRICTS } from './roster.js';

export class SlotBattle extends Battle {
 constructor({ hero = HEROES[0], stage = 0, seed = 1 } = {}) {
  stage = Math.max(0, Math.min(11, Math.floor(stage)));
  const district = DISTRICTS[Math.floor(stage / 4)];
  const area = AREAS.find(a => a.id === district.area);
  const encounter = [...area.battles, area.boss][stage % 4];
  const tier = 1 + Math.floor(stage / 4);
  super({ seed, encounter, player:{ name:hero.name, hp:400+tier*100, maxHp:400+tier*100, attack:2, rapid:4, charge:4, style:{element:hero.element}, folder:[], programs:{floatShoes:true} } });
  for (const enemy of this.livingEnemies()) { enemy.hp = Math.max(300, Math.round(enemy.hp * (enemy.kind === 'navi' ? 1.5 : 3))); enemy.maxHp = enemy.hp; }
  this.hero = hero; this.stage = stage; this.tier = tier; this.district = district;
  this.reelRng = new Rng(seed ^ 0x51a7); this.reels=[0,1,2]; this.rollTimer=0; this.cooldown=0; this.rolls=0; this.match=0;
 }
 // The custom screen is deliberately bypassed. Every hero owns their reel permanently.
 openCustom() { this.turn++; this.onCustomConfirm([]); }
 spin() {
  if (this.phase !== 'fight' || this.paused || this.rollTimer || this.cooldown || this.controller.chips.length) return false;
  this.reels = Array.from({length:3}, () => this.reelRng.int(this.hero.abilities.length));
  this.rollTimer = 72; this.rolls++; return true;
 }
 settle() {
  const count = Math.max(...this.reels.map(x => this.reels.filter(y => y===x).length));
  this.match=count; const multiplier=count===3?2:count===2?1.35:1;
  const chips=this.reels.map(i => {
   const ability=this.hero.abilities[i]; const def=chipDef(ability.key);
   return {key:def.key,name:ability.name,code:'*',def,kind:def.kind,klass:def.klass,damage:Math.round(def.damage*multiplier),element:def.element,boost:0};
  });
  this.controller.setChips(chips); this.cooldown=180;
  this.emit('reelresult',{reels:[...this.reels],match:count});
 }
 step() {
  const pad={};
  if(this.phase==='fight'&&!this.paused) {
   if(this.cooldown>0) this.cooldown--;
   if(this.rollTimer>0 && --this.rollTimer===0) this.settle();
   const p=this.player;
   const targets=this.livingEnemies().filter(e=>!e.hidden);
   const target=targets.sort((a,b)=>Math.abs(a.row-p.row)-Math.abs(b.row-p.row)||a.hp-b.hp)[0];
   // Move into a firing lane; escape dangerous terrain when there is a legal adjacent panel.
   if(target && this.frame%12===0) {
    const wanted=target.row<p.row?'up':target.row>p.row?'down':p.col<2?'right':null;
    const dirs={up:[0,-1],down:[0,1],right:[1,0],left:[-1,0]};
    if(wanted){const [dc,dr]=dirs[wanted]; if(this.canEnter(p,p.col+dc,p.row+dr))pad[wanted]=true;}
   }
   // Pulse A/B to use queued reel abilities and fire between rolls, without manual chip controls.
   if(this.frame%2===0 && target && target.row===p.row) pad.a=this.controller.chips.length>0;
   if(this.frame%24===0) pad.b=true;
  }
  super.step(pad);
 }
}
