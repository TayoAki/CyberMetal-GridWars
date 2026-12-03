import { floorPoint } from '../render/layout.js';
import { STYLES } from './heroActions.js';
const paths={
 hammer:'<path fill="#a96c3f" d="M28 24h8v34h-8z"/><path fill="#a6b8cc" d="M13 10h38v20H13z"/><path stroke="#f0f5ef" d="M18 14h26"/>',
 arrow:'<path fill="none" d="M19 8q38 24 0 48L32 32z"/><path d="M8 32h43m-9-8 12 8-12 8" fill="none"/>',
 rune:'<circle cx="32" cy="32" r="23" fill="none"/><path d="m32 8 17 24-17 24-17-24z"/><circle fill="#fff3dd" cx="32" cy="32" r="6"/>',
 shield:'<path d="M10 10h44l-5 29-17 16-17-16z"/><path stroke="#fff1ca" d="M32 18v25M22 29h20"/>',
 dagger:'<path fill="#dbe5ed" d="m48 7-9 30-12 7-7-7 7-12z"/><path fill="#a26e51" d="m26 37 7 7-14 14-7-7z"/>',
 fire:'<path d="M32 5c5 18 21 19 19 36-2 22-42 23-40-1 0-11 8-17 12-23 0 10 5 11 6 9z"/><path fill="#ffe998" d="M32 29c2 11 10 10 10 18 0 12-20 12-19 0 1-6 6-10 9-18z"/>',
 lightning:'<path d="M32 5 12 35h17l-5 24 29-35H35l8-19z"/>',
 ice:'<path d="m32 5 12 22-12 31-12-31z"/><path fill="none" d="M8 20 56 44M8 44 56 20M32 5v53"/>',
 turret:'<path fill="#7d8da3" d="m20 43-9 13m32-13 10 13M17 28h31v20H17z"/><path d="M10 14h40v20H10z"/><path fill="#dbe4e7" d="M40 20h18v8H40z"/><circle fill="#ffe9a0" cx="22" cy="24" r="5"/>',
 wind:'<path fill="none" d="M8 20h34c18 0 15-16 5-13M8 32h43c13 0 9 15 0 14M14 45h20c13 0 7 13 0 11"/>',
 vine:'<path fill="none" d="M32 58V18"/><path d="M31 39C8 45 6 20 12 14c17 0 20 12 19 25zM33 26C30 8 47 5 55 8c0 18-7 24-22 18z"/>',
 sun:'<circle cx="32" cy="32" r="14"/><path d="M32 3v9m0 40v9M3 32h9m40 0h9M11 11l7 7m28 28 7 7M11 53l7-7m28-28 7-7"/>',
 heal:'<path d="M23 7h18v16h16v18H41v16H23V41H7V23h16z"/>',
 ward:'<path d="M10 10h44l-5 29-17 16-17-16z"/><path fill="none" stroke="#fff1ca" d="m21 30 8 9 17-18"/>',
};
export function abilityIcon(hero,index){
 const key=hero.abilities[index].key;const kind=key.startsWith('recov')?'heal':key.startsWith('barr')?'ward':STYLES[hero.id].effect;
 return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" fill="${hero.color}" stroke="#252039" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${paths[kind]}${index===0?'<path fill="#ffe8a4" d="m53 3 2 5 6 2-6 2-2 5-2-5-6-2 6-2z"/>':''}</svg>`;
}
const circle=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.stroke();};
function burst(g,x,y,r,color){g.fillStyle=color;g.strokeStyle='#30243c';g.lineWidth=.9;g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,rad=i%2?r*.44:r;if(i)g.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);else g.moveTo(x+rad,y);}g.closePath();g.fill();g.stroke();}
const colors={fire:'#ffb05e',aqua:'#a5e8fa',elec:'#e3f7a2',wood:'#a7d688',null:'#d3a0e8'};
export function drawEnemySpell(g,s,frame){
 const p=floorPoint(s.x,s.y);const color=colors[s.element]??'#c8a5ee';
 g.save();g.strokeStyle='#30243c';g.lineWidth=1;g.fillStyle=color;
 if(/reticle|warn|target|tell/.test(s.type)){
  const cells=s.data.cells??[[s.x,s.y]];
  for(const cell of cells){const q=floorPoint(cell[0]??s.x,cell[1]??s.y);g.globalAlpha=.45+Math.sin(frame*.25)*.15;g.fillStyle='#ff986f';g.beginPath();g.ellipse(q.x,q.y,15,6,0,0,Math.PI*2);g.fill();g.stroke();} 
 }else if(/slash|sword|claw|cut/.test(s.type)){
  g.strokeStyle='#ffe4ca';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y-17,15,-1.3,1.3);g.stroke();
 }else if(/wave|quake|ground/.test(s.type)){
  g.beginPath();g.moveTo(p.x-12,p.y);g.quadraticCurveTo(p.x-7,p.y-25,p.x+10,p.y-17);g.quadraticCurveTo(p.x+1,p.y-10,p.x+15,p.y);g.closePath();g.fill();g.stroke();
 }else{
  const yy=p.y-12-(s.z||0);g.globalAlpha=.3;circle(g,p.x-9*s.dir,yy,5);g.globalAlpha=1;
  if(/bomb|shell|rock|meteor/.test(s.type)){g.fillStyle='#6c6882';circle(g,p.x,yy,6);g.strokeStyle='#ffdd91';g.beginPath();g.moveTo(p.x,yy-6);g.lineTo(p.x+4,yy-11);g.stroke();}
  else{circle(g,p.x,yy,4.5);g.fillStyle='#fff7db';g.strokeStyle='transparent';circle(g,p.x-1,yy-1,1.8);}
 }g.restore();
}
export function drawBattleEffects(g,fx){
 for(const f of fx){if(f.age<0)continue;const t=f.age/f.dur,p=floorPoint(f.ev.col??2.5,f.ev.row??1);g.save();g.globalAlpha=Math.max(0,1-t);
  if(/guard|barrier|shield/.test(f.ev.fx)){g.strokeStyle='#d5f1ff';g.lineWidth=1.4;g.beginPath();g.ellipse(p.x,p.y-17,13,20,0,0,Math.PI*2);g.stroke();}
  else if(/heal/.test(f.ev.fx)){g.fillStyle='#bcf5cf';g.fillRect(p.x-1,p.y-28-t*10,3,12);g.fillRect(p.x-6,p.y-24-t*10,13,3);}
  else{const color=/ice|bubble/.test(f.ev.fx)?'#c1eeff':/flame|explosion/.test(f.ev.fx)?'#ffd08b':'#fff0ca';burst(g,p.x+(f.ev.ox||0),p.y-17+(f.ev.oy||0),3+Math.sin(t*Math.PI)*8,color);}
  g.restore();
 }
}
export function drawDamage(g,nums,texts){
 for(const n of [...nums,...texts]){const p=floorPoint(n.col,n.row);g.save();g.globalAlpha=Math.min(1,Math.max(0,(34-n.age)/10));g.font='900 6px system-ui, sans-serif';g.textAlign='center';g.lineWidth=1.6;g.strokeStyle='#292137';g.fillStyle=n.color;const y=p.y-40-Math.min(15,n.age*.55);g.strokeText(n.text,p.x,y);g.fillText(n.text,p.x,y);g.restore();}
}
export function drawObject(g,e){const p=floorPoint(e.col,e.row);g.save();g.fillStyle='#75758a';g.strokeStyle='#30263e';g.lineWidth=1;g.beginPath();g.moveTo(p.x-10,p.y);g.lineTo(p.x-7,p.y-13);g.lineTo(p.x+3,p.y-17);g.lineTo(p.x+11,p.y-6);g.lineTo(p.x+8,p.y);g.closePath();g.fill();g.stroke();g.restore();}
