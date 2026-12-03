import { floorPoint } from '../render/layout.js';
const ellipse=(g,x,y,rx,ry,fill,stroke)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.stroke();}};
function stone(g,x,y,size=1){g.save();g.translate(x,y);g.scale(size,size);g.lineWidth=.65;g.fillStyle='#707184';g.strokeStyle='#39364e';g.beginPath();g.moveTo(-5,1);g.lineTo(-4,-4);g.lineTo(1,-6);g.lineTo(6,-2);g.lineTo(5,2);g.closePath();g.fill();g.stroke();g.strokeStyle='#a0a0af';g.beginPath();g.moveTo(-3,-3);g.lineTo(1,-4);g.lineTo(3,-2);g.stroke();g.restore();}
function grass(g,x,y,color='#6b9e7d'){g.strokeStyle='#243d43';g.lineWidth=.7;g.fillStyle=color;g.beginPath();g.moveTo(x-7,y);g.lineTo(x-6,y-6);g.lineTo(x-2,y-2);g.lineTo(x,y-9);g.lineTo(x+2,y-3);g.lineTo(x+6,y-6);g.lineTo(x+5,y+1);g.closePath();g.fill();g.stroke();}
function puddle(g,x,y,color){ellipse(g,x,y,12,4,color,'#454c6d');g.strokeStyle='#e2ecdf77';g.lineWidth=.6;g.beginPath();g.ellipse(x-2,y-1,7,2,0,Math.PI,Math.PI*1.8);g.stroke();}
export function drawTerrain(g,b,t){
 const metro=b.tier===2,roof=b.tier===3;
 // Irregular surface marks replace the panel overlay; walkable space stays readable.
 g.save();g.lineWidth=.6;g.strokeStyle=roof?'#c8bedb30':'#cbb5a630';
 for(let i=0;i<13;i++){
  const x=9+(i*47)%218,y=82+(i*19)%64;
  g.beginPath();g.moveTo(x-8,y);g.lineTo(x,y-2);g.lineTo(x+7,y+1);g.lineTo(x+12,y-1);g.stroke();
 }
 if(metro){
  for(const y of [72,77]){g.strokeStyle='#202637';g.lineWidth=1.4;g.beginPath();g.moveTo(6,y);g.lineTo(230,y-6);g.stroke();g.strokeStyle='#9a99ac';g.lineWidth=.5;g.stroke();}
  puddle(g,18,112,'#5a859b77');puddle(g,222,142,'#45788b88');
  g.fillStyle='#e0bc7177';for(let i=0;i<6;i++)g.fillRect(6+i*7,80,4,1.5);
 }else if(roof){
  g.fillStyle='#6d6f8c';g.strokeStyle='#383348';g.lineWidth=1;
  g.beginPath();g.roundRect(6,69,20,12,2);g.fill();g.stroke();
  for(let i=0;i<5;i++){g.beginPath();g.moveTo(9,72+i*1.5);g.lineTo(23,72+i*1.5);g.stroke();}
  g.strokeStyle='#b1c1bb';g.lineWidth=2;g.beginPath();g.moveTo(224,77);g.lineTo(233,77);g.lineTo(233,105);g.stroke();
  puddle(g,211,151,'#668aaf66');
 }else{
  grass(g,12,85);grass(g,230,119);grass(g,20,150);grass(g,223,151);
  puddle(g,9,132,'#5c918977');
 }
 // Foreground debris sits outside the actors' travel lanes, not on invisible blockers.
 for(const [x,y,s] of [[5,98,.8],[235,91,1.1],[8,153,1.3],[232,153,1.5],[32,157,.7],[207,157,.6]])stone(g,x,y,s);
 // Existing mechanical hazards retain recognizable, non-square terrain art.
 for(let row=0;row<3;row++)for(let col=0;col<6;col++){
  const type=b.field.typeAt(col,row),p=floorPoint(col,row);
  if(type==='broken'){
   ellipse(g,p.x,p.y-4,15,7,'#242b3e','#72677e');ellipse(g,p.x,p.y-5,10,4,'#151b2b');
   stone(g,p.x-12,p.y, .7);stone(g,p.x+12,p.y-7,.8);
  }else if(type==='ice')puddle(g,p.x,p.y-4,'#a2dce6b0');
  else if(type==='lava'||type==='poison'){
   puddle(g,p.x,p.y-4,type==='lava'?'#e89a6688':'#ad78c788');
   ellipse(g,p.x+Math.sin(t/20+col)*4,p.y-7,1.4,1,type==='lava'?'#ffe5a1':'#d2efb3');
  }else if(type==='grass')grass(g,p.x+10,p.y+1);
  else if(type==='cracked'){
   g.strokeStyle='#39394e';g.beginPath();g.moveTo(p.x-12,p.y-10);g.lineTo(p.x-3,p.y-7);g.lineTo(p.x,p.y);g.lineTo(p.x+9,p.y+1);g.stroke();
  }
 }
 // Small ambient motes move independently of combat without covering silhouettes.
 for(let i=0;i<7;i++){const x=(i*37+t*.025)%240,y=66+(i*13)%88+Math.sin(t/70+i)*2;ellipse(g,x,y,.45,.45,roof?'#c8bdff66':'#ffe3a366');}
 g.restore();
}
