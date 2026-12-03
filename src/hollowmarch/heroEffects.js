import { floorPoint } from '../render/layout.js';
const line=(g,x,y,a,b)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();};
const ring=(g,x,y,r,flat=1)=>{g.beginPath();g.ellipse(x,y,r,r*flat,0,0,Math.PI*2);g.stroke();};
export function drawHeroEffects(g,b){
 for(const f of b.heroEffects){
  const t=Math.max(0,Math.min(1,(b.fightFrames-f.start)/f.duration));
  const a=floorPoint(f.from.col,f.from.row),z=floorPoint(f.to.col,f.to.row);
  a.y-=17;z.y-=17;
  const x=a.x+(z.x-a.x)*t,y=a.y+(z.y-a.y)*t;
  const power=f.power??1;
  g.save();g.strokeStyle=f.color;g.fillStyle=f.color;g.lineWidth=1.2;g.lineCap='round';g.globalAlpha=Math.min(1,(1-t)*4);
  switch(f.kind){
   case 'wrench':
    g.translate(x,y);g.rotate(t*7);g.strokeStyle='#29283e';g.fillStyle='#c0ceda';g.lineWidth=1;
    g.fillRect(-2,-6,4,18);g.strokeRect(-2,-6,4,18);g.beginPath();g.arc(0,-6,6,-.4,Math.PI+ .4);g.lineTo(-2,-5);g.lineTo(2,-5);g.closePath();g.fill();g.stroke();break;
   case 'spear':
    g.translate(z.x,z.y);g.rotate(Math.atan2(z.y-a.y,z.x-a.x));g.strokeStyle='#a8794e';g.lineWidth=2;line(g,-21,0,0,0);g.fillStyle='#b8f7ef';g.beginPath();g.moveTo(7,0);g.lineTo(-2,-3);g.lineTo(-2,3);g.closePath();g.fill();break;
   case 'ringblade':
    g.strokeStyle='#d5fff1';g.lineWidth=2.2;ring(g,z.x,z.y,8+Math.sin(t*Math.PI)*5);g.lineWidth=.7;ring(g,z.x,z.y,5);break;
   case 'frostfan':
    g.translate(z.x,z.y);g.rotate(-.8+t*1.6);g.fillStyle='#bae8ef99';g.beginPath();g.moveTo(0,8);g.arc(0,8,19,-2.7,-.5);g.closePath();g.fill();g.stroke();for(let i=0;i<5;i++){const ang=-2.7+i*.55;line(g,0,8,Math.cos(ang)*19,8+Math.sin(ang)*19);}break;
   case 'arrow':{
    const angle=Math.atan2(z.y-a.y,z.x-a.x);g.translate(x,y);g.rotate(angle);
    line(g,-11,0,6,0);g.beginPath();g.moveTo(9,0);g.lineTo(3,-2.5);g.lineTo(3,2.5);g.closePath();g.fill();
    line(g,-9,0,-12,-3);line(g,-9,0,-12,3);break;
   }
   case 'hammer':{
    g.translate(z.x,z.y-8);g.rotate(-1+t*2.4);g.fillStyle='#edb768';g.fillRect(-1,-4,2,18);g.fillStyle='#c1c4d8';g.fillRect(-7,-8,14,7);break;
   }
   case 'quake':
    ring(g,z.x,z.y+17,8+t*35,.32);ring(g,z.x,z.y+17,3+t*23,.32);
    for(let i=0;i<8;i++){const ang=i*Math.PI/4;line(g,z.x+Math.cos(ang)*7,z.y+17+Math.sin(ang)*3,z.x+Math.cos(ang)*(10+t*27),z.y+17+Math.sin(ang)*(6+t*9));}break;
   case 'dagger':
    g.strokeStyle='#fff0e3';g.lineWidth=2.4;line(g,z.x-10+t*15,z.y-11,z.x+8-t*7,z.y+10);
    if(power>1)line(g,z.x+10-t*15,z.y-11,z.x-8+t*7,z.y+10);break;
   case 'shield':case 'ward':{
    const center=f.kind==='ward'?a:z;g.translate(center.x,center.y);g.globalAlpha*=.8;
    g.beginPath();g.moveTo(-10,-13);g.lineTo(10,-13);g.lineTo(8,4);g.lineTo(0,12);g.lineTo(-8,4);g.closePath();g.stroke();
    line(g,0,-8,0,5);line(g,-5,-2,5,-2);break;
   }
   case 'rune':
    g.translate(z.x,z.y);g.rotate(t*2);ring(g,0,0,8+power*4);
    g.strokeRect(-7,-7,14,14);g.rotate(Math.PI/4);g.strokeRect(-7,-7,14,14);
    if(power>1){g.lineWidth=2;ring(g,0,0,25*(1-t));}break;
   case 'fire':
    for(let i=0;i<5;i++){const dx=(i-2)*5*power;g.beginPath();g.moveTo(z.x+dx-4,z.y+14);g.quadraticCurveTo(z.x+dx-9,z.y,z.x+dx+Math.sin(t*12+i)*6,z.y-10-power*6);g.quadraticCurveTo(z.x+dx+10,z.y+4,z.x+dx+4,z.y+14);g.closePath();g.fill();}break;
   case 'lightning':
    g.strokeStyle='#b6fbff';g.lineWidth=1.8;g.beginPath();g.moveTo(a.x,a.y);
    for(let i=1;i<=8;i++){const u=i/8;g.lineTo(a.x+(z.x-a.x)*u+(i%2?4:-4),a.y+(z.y-a.y)*u+(i%2?-5:5));}g.stroke();break;
   case 'ice':
    for(let i=0;i<5;i++){const dx=(i-2)*6;g.beginPath();g.moveTo(z.x+dx-3,z.y+17);g.lineTo(z.x+dx,z.y-8-Math.sin(i+1)*7);g.lineTo(z.x+dx+4,z.y+17);g.closePath();g.fill();}
    ring(g,z.x,z.y+15,18,.35);break;
   case 'turret':
    g.fillStyle='#71788b';g.fillRect(a.x-7,a.y+6,14,11);g.fillStyle='#e7b567';g.fillRect(a.x-9,a.y,18,9);g.fillRect(a.x+5,a.y+2,9,3);
    line(g,a.x-5,a.y+16,a.x-10,a.y+21);line(g,a.x+5,a.y+16,a.x+10,a.y+21);break;
   case 'gear':
    g.translate(x,y);g.rotate(t*10);ring(g,0,0,4);for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.fillRect(3,-1,3,2);}break;
   case 'wind':
    for(let i=0;i<4;i++){g.beginPath();g.ellipse(z.x,z.y+i*5-8,8+i*3+power*2,3, t*4,0,Math.PI*1.65);g.stroke();}break;
   case 'vine':
    g.lineWidth=2;for(let i=0;i<3;i++){g.beginPath();g.moveTo(z.x-12+i*12,z.y+17);g.bezierCurveTo(z.x+18-i*8,z.y+3,z.x-18+i*8,z.y-5,z.x-8+i*8,z.y-17);g.stroke();}break;
   case 'sun':
    ring(g,z.x,z.y,9+Math.sin(t*Math.PI)*7*power);
    for(let i=0;i<8;i++){const angle=i*Math.PI/4+t;line(g,z.x+Math.cos(angle)*12,z.y+Math.sin(angle)*12,z.x+Math.cos(angle)*22,z.y+Math.sin(angle)*22);}break;
   case 'heal':
    g.fillStyle='#b6f7ca';g.fillRect(a.x-2,a.y-10-t*8,4,15);g.fillRect(a.x-7,a.y-5-t*8,14,4);ring(g,a.x,a.y+17,10+t*12,.35);break;
  }
  g.restore();
 }
}
