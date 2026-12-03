import { source, wait } from '../engine/combat.js';

// Attack identity belongs to the hero, not to a renamed cannon chip. The old chip
// definitions still provide reel damage/support values and match multipliers.
export const STYLES = {
 torren: { range:1, pace:65, basic:'Hammer swing', signature:'Earthbreaker', effect:'hammer' },
 vey:    { range:3, pace:48, basic:'Bow shot', signature:'Hawkeye volley', effect:'arrow', lane:true },
 sable:  { range:3, pace:58, basic:'Rune curse', signature:'Astral collapse', effect:'rune' },
 brann:  { range:1, pace:62, basic:'Shield bash', signature:'Oathkeeper', effect:'shield' },
 nyx:    { range:1, pace:38, basic:'Dagger cut', signature:'Shadow execution', effect:'dagger' },
 ember:  { range:3, pace:56, basic:'Flame lash', signature:'Phoenix eruption', effect:'fire' },
 volt:   { range:1, pace:44, basic:'Spear thrust', signature:'Storm circuit', effect:'lightning' },
 iris:   { range:3, pace:60, basic:'Frost fan', signature:'Winter prison', effect:'ice' },
 rook:   { range:3, pace:60, basic:'Wrench toss', signature:'Pocket sentry', effect:'turret', lane:true },
 mira:   { range:1, pace:42, basic:'Ringblade kick', signature:'Cyclone dance', effect:'wind' },
 thorn:  { range:2, pace:60, basic:'Vine lash', signature:'Briar cage', effect:'vine' },
 lumen:  { range:3, pace:64, basic:'Radiant brand', signature:'Dawn sanctuary', effect:'sun' },
};
const distance=(a,b)=>Math.abs(a.col-b.col)+Math.abs(a.row-b.row);
export function inReach(b, target) {
 const style=STYLES[b.hero.id];
 return target?.alive && !target.hidden && distance(b.player,target)<=style.range && (!style.lane || b.player.row===target.row);
}
export function effect(b, kind, from, to=from, duration=24, power=1) {
 b.heroEffects.push({kind, from:{col:from.col,row:from.row}, to:{col:to.col,row:to.row}, start:b.fightFrames,duration,power,color:b.hero.color});
}
function damage(b, enemy, amount, extra={}) {
 if(!enemy?.alive || enemy.hidden)return false;
 const hit={damage:Math.round(amount),element:b.hero.element,isChip:true,flinch:false,...extra};
 return b.applyHit(enemy,hit,source(b.player,hit)).connected;
}
function nearby(b,center,radius=1){return b.livingEnemies().filter(e=>!e.hidden && distance(e,center)<=radius);}

export function* heroAction(b, target, chip=null) {
 const p=b.player, style=STYLES[b.hero.id], signature=!!chip && chip.slot===0;
 const support=chip?.def.behavior;
 const amount=chip?chip.damage:12+b.tier*3;
 p.setAnim('attack');
 b.emit('heroaction',{hero:b.hero.id,name:chip?.name??style.basic,signature});
 if(support==='recover' || support==='barrier') {
  effect(b,support==='recover'?'heal':'ward',p,p,32);
  yield* wait(12);
  if(support==='recover') b.heal(p,amount);else p.barrierHp=Math.max(p.barrierHp,amount);
  yield* wait(12);return;
 }
 if(!target?.alive)return;
 // Wind-up reads clearly before the attack. Combat can interrupt this generator.
 const basicEffect={rook:'wrench',volt:'spear',mira:'ringblade',iris:'frostfan'}[b.hero.id]??style.effect;
 effect(b,signature?style.effect:basicEffect,p,target,28,signature?1.8:1);
 yield* wait(style.range===1?8:12);
 if(!target.alive || target.hidden)return;
 if(!signature) {
  if(!inReach(b,target))return;
  damage(b,target,amount,{stun:b.hero.id==='iris'?12:0});
  if(b.hero.id==='lumen') b.heal(p,3);
  yield* wait(10);return;
 }
 switch(b.hero.id) {
  case 'torren':
   if(!inReach(b,target))break;
   effect(b,'quake',target,target,36,2);
   for(const e of nearby(b,target))damage(b,e,amount,{stun:24,breaksGuard:true});
   break;
  case 'vey':
   // Three individually timed arrows; each can select a surviving target.
   for(let i=0;i<3;i++){
    const e=b.livingEnemies().filter(x=>!x.hidden).sort((a,z)=>a.hp-z.hp)[0];if(!e)break;
    effect(b,'arrow',p,e,12,1.5);yield* wait(10);damage(b,e,amount*.52);
   }break;
  case 'sable': {
   const center={col:target.col,row:target.row};effect(b,'rune',center,center,38,2);
   yield* wait(18);for(const e of nearby(b,center,2))damage(b,e,amount,{stun:20});break;
  }
  case 'brann':
   if(!inReach(b,target))break;
   p.barrierHp=Math.max(p.barrierHp,Math.round(amount*.8));
   effect(b,'ward',p,p,36,1.8);damage(b,target,amount,{stun:36,breaksGuard:true});break;
  case 'nyx':
   if(!inReach(b,target))break;
   p.invisTimer=25;effect(b,'dagger',p,target,24,2);
   damage(b,target,amount*(target.hp<=target.maxHp*.35?2.5:1.3),{breaksGuard:true});break;
  case 'ember': {
   const center={col:target.col,row:target.row};effect(b,'fire',center,center,50,2);
   for(let tick=0;tick<3;tick++){
    for(const e of nearby(b,center))damage(b,e,amount*.55);
    yield* wait(12);
   }break;
  }
  case 'volt': {
   if(!inReach(b,target))break;
   let from=p;const victims=b.livingEnemies().filter(e=>!e.hidden).sort((a,z)=>distance(a,target)-distance(z,target));
   for(const e of victims.slice(0,3)){effect(b,'lightning',from,e,18,2);damage(b,e,amount,{stun:30});from=e;yield* wait(7);}break;
  }
  case 'iris':
   for(const e of nearby(b,target)){effect(b,'ice',e,e,55,2);damage(b,e,amount,{stun:90});}break;
  case 'rook':
   // Sentry persists independently of the hero's next movement/action.
   b.sentry={col:p.col,row:p.row,remaining:240,next:0,damage:Math.round(amount*.38)};
   effect(b,'turret',p,p,240,2);break;
  case 'mira':
   if(!inReach(b,target))break;
   effect(b,'wind',p,p,32,2);
   for(const e of nearby(b,p,2))damage(b,e,amount,{push:e.col>=p.col?1:-1,stun:15});break;
  case 'thorn':
   for(const e of nearby(b,target)){effect(b,'vine',e,e,65,2);damage(b,e,amount,{stun:70});}break;
  case 'lumen':
   effect(b,'sun',p,p,45,2);b.heal(p,Math.round(amount*.8));p.barrierHp=Math.max(p.barrierHp,Math.round(amount*.5));
   for(const e of nearby(b,target))damage(b,e,amount*.75);break;
 }
 yield* wait(14);
}

// A short BFS finds real, unoccupied panels. Melee heroes approach to weapon range;
// ranged heroes step out of firing lanes between attacks and return to aim.
export function movement(b, target) {
 if(!target)return null;
 const p=b.player, style=STYLES[b.hero.id];
 const dirs=[['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]];
 const queue=[{col:p.col,row:p.row,first:null,steps:0}], seen=new Set([`${p.col},${p.row}`]);
 for(let i=0;i<queue.length;i++)for(const [key,dc,dr] of dirs){
  const node=queue[i],col=node.col+dc,row=node.row+dr,id=`${col},${row}`;
  if(seen.has(id)||!b.canEnter(p,col,row))continue;
  seen.add(id);queue.push({col,row,first:node.first??key,steps:node.steps+1});
 }
 const resting=style.range>1 && b.basicCooldown>24 && !b.controller.chips.length;
 const preferred=Math.min(style.range,style.range===1?1:2);
 function score(cell){
  const dist=distance(cell,target);let n=Math.abs(dist-preferred)*7+cell.steps*.35;
  if(style.lane&&!resting)n+=Math.abs(cell.row-target.row)*12;
  if(resting&&cell.row===target.row)n+=22;
  if(style.range>1&&dist<2)n+=20;
  if(cell.col>target.col)n+=5;
  if(['lava','poison','broken'].includes(b.field.typeAt(cell.col,cell.row)))n+=50;
  for(const s of b.spells)if(s.alive&&s.team!==p.team&&Math.abs(s.x-cell.col)<1&&Math.abs(s.y-cell.row)<.6)n+=24;
  return n;
 }
 queue.sort((a,z)=>score(a)-score(z));return queue[0].first;
}
