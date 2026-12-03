import { heroAction, movement, inReach, STYLES, effect } from './heroActions.js';
import { source } from '../engine/combat.js';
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
  this.heroEffects=[]; this.basicCooldown=0; this.sentry=null;
  this.reelRng = new Rng(seed ^ 0x51a7); this.reels=[0,1,2]; this.rollTimer=0; this.cooldown=0; this.rolls=0; this.match=0;
 }
 // This mode allows heroes to cross the field. Occupancy and holes still apply.
 canEnter(e,c,r,opts={}) { return super.canEnter(e,c,r,e===this.player?{...opts,ignoreArea:true}:opts); }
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
   return {slot:i,key:def.key,name:ability.name,code:'*',def,kind:def.kind,klass:def.klass,damage:Math.round(def.damage*multiplier),element:def.element,boost:0};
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
   if(this.basicCooldown>0)this.basicCooldown--;
   this.heroEffects=this.heroEffects.filter(f=>this.fightFrames-f.start<f.duration);
   if(this.sentry){
    const sentry=this.sentry;
    if(--sentry.remaining<=0)this.sentry=null;
    else if(--sentry.next<=0){
     sentry.next=45;const enemy=this.livingEnemies().find(e=>!e.hidden);
     if(enemy){effect(this,'gear',sentry,enemy,16);const hit={damage:sentry.damage,isChip:true};this.applyHit(enemy,hit,source(p,hit));}
    }
   }
   if(target)this.player.facing=target.col<this.player.col?-1:1;
   const controller=this.controller;
   const free=!controller.action && !p.flinchTimer && !p.stunTimer && !p.slide;
   if(free){
    const chip=controller.nextChip;
    const support=chip && ['recover','barrier'].includes(chip.def.behavior);
    if((support || inReach(this,target)) && (chip || this.basicCooldown===0)){
     if(chip){controller.chips.shift();controller.chipsUsed++;this.emit('chipuse',{name:chip.name,key:chip.key});}
     controller.startAction(heroAction(this,target,chip));
     this.basicCooldown=STYLES[this.hero.id].pace;
    }else if(target && this.frame%10===0){
     const direction=movement(this,target);if(direction)pad[direction]=true;
    }
   }
  }
  super.step(pad);
 }
}
