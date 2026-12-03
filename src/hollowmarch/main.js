import { drawTerrain } from './terrain.js';
import { drawHeroEffects } from './heroEffects.js';
import { SlotBattle } from './battle.js';
import { HEROES, DISTRICTS } from './roster.js';
import { BattleView } from '../render/battleView.js';
import { abilityIcon, drawEnemySpell, drawBattleEffects, drawDamage, drawObject } from './art.js';
import { floorPoint } from '../render/layout.js';
const $=id=>document.getElementById(id), canvas=$('battle'), ctx=canvas.getContext('2d');
const assets=new Map();
function asset(name){if(!assets.has(name)){const image=new Image();image.src=`/assets/hollowmarch/${name}.webp`;assets.set(name,image);}return assets.get(name);}
let saved={hero:'torren',unlocked:0};try{const s=JSON.parse(localStorage.getItem('hollowmarch-slots-v1'));if(s&&HEROES.some(h=>h.id===s.hero))saved={hero:s.hero,unlocked:Math.min(11,Math.max(0,Number(s.unlocked)||0))};}catch{}
let b,view,stage=saved.unlocked,hero=HEROES.find(h=>h.id===saved.hero),resultShown=false,manualPause=false,overlayOpen=false,toastUntil=0;
const save=()=>{try{localStorage.setItem('hollowmarch-slots-v1',JSON.stringify(saved));}catch{}};
const spriteId=()=>hero.id+(b.tier>1?`-l${b.tier}`:'');
class IllustratedView extends BattleView{
 spellSprite(g,s){drawEnemySpell(g,s,this.t);}
 drawNumbers(g){drawDamage(g,this.nums,this.texts);}
 bodyPos(e){
  const target=super.bodyPos(e);this.positions??=new Map();
  const p=this.positions.get(e.id)??{...target};
  p.moving=Math.abs(p.x-target.x)+Math.abs(p.y-target.y)>1;
  p.x+=(target.x-p.x)*.3;p.y+=(target.y-p.y)*.3;p.floor=p.y;
  this.positions.set(e.id,p);return p;
 }
 draw(g){
  const bg=asset(b.district.map);if(bg.complete&&bg.naturalWidth)g.drawImage(bg,0,0,240,160);else{g.fillStyle='#30314a';g.fillRect(0,0,240,160);}
  g.fillStyle='#17152d30';g.fillRect(0,0,240,160);
  drawTerrain(g,b,this.t);
  this.drawBodiesAndSpells(g);
  drawBattleEffects(g,this.fx);
  drawHeroEffects(g,b);
  this.drawNumbers(g);
 }
 drawBody(g,e){
  if(e.hidden||e.removed)return;
  if(e.kind==='object'){drawObject(g,e);return;}
  const p=this.bodyPos(e),isHero=e===b.player;
  const idx=e.kind==='navi'?0:1+(e.id%2);
  const id=isHero?spriteId():b.district.villains[idx];
  const moving=!!(p.moving||e.offsetX||e.offsetY||e.anim==='move');
  const attacking=isHero?!!b.controller.action||e.anim==='shoot':!['idle','move','hurt'].includes(e.anim);
  const pose=moving?'stride':attacking?'strike':'idle';const im=asset(`${id}-${pose}`);
  const idle=asset(`${id}-idle`);const image=im.complete&&im.naturalWidth?im:idle;
  const animated=image===im&&pose!=='idle';const frameW=animated?(isHero?320:224):image.naturalWidth;
  const n=animated?Math.max(1,Math.round(image.naturalWidth/frameW)):1;
  const f=animated?Math.floor((attacking?e.animT:this.t)/9)%n:0;
  const h=e.kind==='navi'?47:40,w=isHero?h*10/7:h;
  g.save();if(this.flash.has(e.id))g.filter='brightness(1.5)';if(isHero&&e.facing<0){g.translate(p.x*2,0);g.scale(-1,1);}if(!e.alive)g.globalAlpha=Math.max(0,e.deleteTimer/30);if(e.iframes&&this.t%8<3)g.globalAlpha=.6;
  g.fillStyle='#0b14264d';g.beginPath();g.ellipse(p.x,p.y,10,2.5,0,0,Math.PI*2);g.fill();
  const bob=moving?0:Math.sin(this.t/18+e.id)*.45;
  if(image.complete&&image.naturalWidth)g.drawImage(image,f*frameW,0,frameW,image.naturalHeight,p.x-w/2,p.y-h*.96-(e.z||0)+bob,w,h);
  g.fillStyle='#142331';g.fillRect(p.x-10,p.y+2,20,1.7);g.fillStyle=isHero?'#9be5bb':'#f6a78e';g.fillRect(p.x-10,p.y+2,20*Math.max(0,e.hp/e.maxHp),1.7);
  if(e.barrierHp>0){g.strokeStyle='#a0dfff';g.lineWidth=.7;g.beginPath();g.ellipse(p.x,p.y-16,15,20,0,0,Math.PI*2);g.stroke();}g.restore();
 }
}
function start(next=stage){stage=next;b=new SlotBattle({hero,stage,seed:crypto.getRandomValues(new Uint32Array(1))[0]});view=new IllustratedView(b,{hud:false,reduceFlash:matchMedia('(prefers-reduced-motion: reduce)').matches});manualPause=false;overlayOpen=false;resultShown=false;$('overlay').hidden=true;$('pause').textContent='Ⅱ';$('heroName').textContent=hero.name;$('portrait').src=`/assets/hollowmarch/${spriteId()}-portrait.webp`;$('tier').textContent=['OUTSIDER','STREETWISE','AWAKENED'][b.tier-1];$('stageName').textContent=`${b.district.name} · ${stage%4===3?'Boss':stage%4+1+'/3'}`;document.documentElement.style.setProperty('--hero',hero.color);toast('Tap SPIN. Your hero handles the fighting.',180);}
function toast(text,frames=120){$('toast').textContent=text;toastUntil=b.frame+frames;}
function close(){overlayOpen=false;$('overlay').hidden=true;b.paused=manualPause||document.hidden;}
function show(html){overlayOpen=true;b.paused=true;$('overlay').innerHTML=html;$('overlay').hidden=false;$('overlay').querySelector('[data-close]')?.addEventListener('click',close);}
$('heroes').onclick=()=>{show('<button class="close" data-close>Done</button><h1>Choose your outsider</h1><p>12 heroes. Each brings their own permanent reel.</p><div class="cards">'+HEROES.map(h=>`<button class="hero ${h===hero?'selected':''}" data-hero="${h.id}"><img src="/assets/hollowmarch/${h.id}-portrait.webp" alt=""><strong>${h.name}</strong><small>${h.role}</small><small class="ability-icons">${h.abilities.map((a,i)=>abilityIcon(h,i)).join('')}</small></button>`).join('')+'</div>');document.querySelectorAll('[data-hero]').forEach(el=>el.onclick=()=>{hero=HEROES.find(h=>h.id===el.dataset.hero);saved.hero=hero.id;save();start();});};
$('map').onclick=()=>{show('<button class="close" data-close>Back</button><h1>A city out of place</h1><p>Clear each district to evolve your hero.</p><div class="map">'+DISTRICTS.map((d,i)=>`<div class="district"><small>${d.faction}</small><h2>${d.name}</h2><div class="nodes">${[0,1,2,3].map(n=>`<button data-stage="${i*4+n}" ${i*4+n>saved.unlocked?'disabled':''} aria-label="${d.name} encounter ${n+1}">${i*4+n>saved.unlocked?'🔒':n===3?'♛':n+1}</button>`).join('')}</div></div>`).join('')+'</div>');document.querySelectorAll('[data-stage]').forEach(el=>el.onclick=()=>start(Number(el.dataset.stage)));};
$('pause').onclick=()=>{manualPause=!manualPause;b.paused=manualPause||overlayOpen;$('pause').textContent=manualPause?'▶':'Ⅱ';};
$('spin').onclick=()=>{if(b.spin()){toast('');navigator.vibrate?.(12);}};
document.addEventListener('visibilitychange',()=>{b.paused=document.hidden||manualPause||overlayOpen;last=performance.now();acc=0;});
function tick(){
 b.step();const events=b.drainEvents();view.consume(events);view.update();
 const special=events.find(e=>e.type==='heroaction'&&e.signature);if(special)toast(special.name,80);
 const reelEvent=events.find(e=>e.type==='reelresult');if(reelEvent)toast(b.match===3?'TRIPLE MATCH · ×2 POWER':b.match===2?'DOUBLE MATCH · BOOSTED':'Abilities unleashed');
 if(b.frame>toastUntil)$('toast').textContent='';
 if(b.done&&!resultShown){resultShown=true;const won=b.result.won;if(won){saved.unlocked=Math.max(saved.unlocked,Math.min(11,stage+1));save();}show(`<div class="result"><span>${b.district.faction}</span><h1>${won?(stage%4===3?'DISTRICT CLEARED':'VICTORY'):'RISE AGAIN'}</h1><p>${won&&stage===11?'The city is yours. Replay with another hero.':won&&stage%4===3?'New district. New look. More power.':won?'Your next encounter awaits.':'Try another hero or roll more often.'}</p><button id="next">${won&&stage<11?'Continue':'Play again'}</button><span class="muted">${b.rolls} rolls · ${Math.round(b.fightFrames/60)} seconds</span></div>`);$('next').onclick=()=>start(won&&stage<11?stage+1:stage);}
}
function render(){
 ctx.setTransform(6,0,0,6,0,-150);ctx.imageSmoothingEnabled=true;view.draw(ctx);
 $('hp').textContent=`${Math.max(0,b.player.hp)} / ${b.player.maxHp} HP`;
 document.querySelectorAll('.reel').forEach((el,i)=>{const rolling=b.rollTimer>0 && b.rollTimer>(2-i)*18;const ix=rolling?Math.floor(b.frame/4+i)%4:b.reels[i],a=hero.abilities[ix];el.classList.toggle('rolling',rolling);el.classList.toggle('match',!rolling&&b.match>1&&b.reels.filter(x=>x===ix).length>1);if(el.dataset.icon!==hero.id+ix){el.querySelector('b').innerHTML=abilityIcon(hero,ix);el.dataset.icon=hero.id+ix;}el.querySelector('small').textContent=a.name;});
 const busy=b.rollTimer||b.cooldown||b.controller.chips.length;
 $('spin').disabled=b.phase!=='fight'||b.paused||!!busy;
 $('spin').innerHTML=b.rollTimer?'ROLLING<small>LET FATE DECIDE</small>':b.cooldown?`${Math.ceil(b.cooldown/60)}s<small>RECHARGING</small>`:b.controller.chips.length?'CASTING<small>ABILITIES QUEUED</small>':'SPIN<small>ROLL YOUR ABILITIES</small>';
}
start();let last=performance.now(),acc=0;function loop(now){acc+=Math.min(100,now-last);last=now;while(acc>=1000/60){if(!b.paused)tick();acc-=1000/60;}render();requestAnimationFrame(loop);}requestAnimationFrame(loop);
window.__slotGame={get battle(){return b;},start,heroes:HEROES};
