import source from '../core/scene-data.js';
import { blocks, roads, trackPoint } from '../core/layout.js';
import { circle, mapBuildings, mapOutline, mapPaths, mapPitches, plazaCenter, plazaRadius, toLocal } from '../core/plan.js';
import { inside } from '../core/collision.js';
import { standSite } from '../core/stand-plan.js';
import { addCourts } from '../terrain/sports-courts.js';

const pitchLayers=source.ground.slice(77,97).map(item=>({
  path:item.ring.map(p=>toLocal(trackPoint(p))),
  color:item.fill||item.stroke,
  stroke:item.fill?0:item.width,
}));
const courts=[];
addCourts(courts);
courts.sort((a,b)=>a.order-b.order);
const canopies=source.objects.filter(item=>item.type==='tree').map(item=>({
  point:toLocal([item.x,item.y]), size:item.r, seed:item.seed,
})).filter(({point})=>inside(mapOutline,...point) &&
  ![...mapBuildings,...mapPitches].some(ring=>inside(ring,...point)));

const roofs={
  'east-wing':['#f5e8d5','#d8b395'],
  'gate-wing':['#d4ab94','#a27362'],
  'blue-hall':['#c0d8df','#799fae'],
  hall:['#fbf2e0','#b98270'],
  'hall-side':['#f5e8d3','#b98270'],
  courtyard:['#e6ab54','#af6b40'],
  'west-wing':['#efdbc5','#b88168'],
  center:['#faf3e6','#c1a396'],
  library:['#f7efde','#c39d83'],
  'track-wing':['#efddcb','#ab7e6a'],
  'far-wing':['#e3e3d8','#a68875'],
  arc:['#f1eeea','#a6a89d'],
};
const stand=[[-14,-4],[14,-4],[14,4],[-14,4]].map(([x,z])=>toLocal(standSite(x,z)));

export function paintAerialBase(ctx,project){
  const {width,height}=ctx.canvas;
  const metre=Math.hypot(...project(1,0).map((n,i)=>n-project(0,0)[i]));
  const detail=Math.max(.6,metre);
  function trace(points,dx=0,dy=0){
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x+dx,y+dy):ctx.moveTo(x+dx,y+dy));
  }
  function shape(points,fill,stroke=null,lineWidth=1){
    trace(points);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
    if(stroke){
      ctx.strokeStyle=stroke;
      ctx.lineWidth=lineWidth;
      ctx.stroke();
    }
  }
  function polygon(ring,fill,stroke,lineWidth){
    shape(ring.map(p=>project(...p)),fill,stroke,lineWidth);
  }
  function line(path,color,widthInPixels){
    trace(path.map(p=>project(...p)));
    ctx.strokeStyle=color;
    ctx.lineWidth=widthInPixels;
    ctx.stroke();
  }

  const background=ctx.createLinearGradient(0,0,width,height);
  background.addColorStop(0,'#faf5e6');
  background.addColorStop(1,'#e9e3d3');
  ctx.fillStyle=background;
  ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='#c6bba153';
  ctx.lineWidth=.65;
  for(let y=9;y<height;y+=18){
    for(let x=9;x<width;x+=18)ctx.strokeRect(x,y,1,1);
  }

  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const {pts,width:roadWidth} of roads){
    const points=pts.map(toLocal);
    line(points,'#b7ae9a',(roadWidth+3)*metre);
    line(points,'#cfcaad',roadWidth*metre);
    ctx.setLineDash([5*detail,4*detail]);
    line(points,'#f5edda',.75*detail);
    ctx.setLineDash([]);
  }

  const outline=mapOutline.map(p=>project(...p));
  shape(outline.map(([x,y])=>[x+2*detail,y+4*detail]),'#67614336');
  const lawn=ctx.createLinearGradient(0,0,width,height);
  lawn.addColorStop(0,'#c8d59b');
  lawn.addColorStop(.65,'#dce4b7');
  lawn.addColorStop(1,'#b7ca91');
  shape(outline,lawn,'#829877',1.1*detail);
  ctx.save();
  ctx.clip();
  for(const {point,size,seed} of canopies){
    const [x,y]=project(...point);
    const r=Math.max(1,Math.min(5.8,size)*metre*.8);
    ctx.beginPath();
    ctx.arc(x+r*.23,y+r*.34,r,0,Math.PI*2);
    ctx.fillStyle='#42513b49';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=seed<-.1?'#68875a':seed>.5?'#9bb367':'#7d9d64';
    ctx.fill();
    if(metre>1){
      ctx.beginPath();
      ctx.arc(x-r*.22,y-r*.3,r*.53,0,Math.PI*2);
      ctx.fillStyle='#d9e8b141';
      ctx.fill();
    }
  }
  for(const path of mapPaths){
    line(path,'#a7ad87',6.9*metre);
    line(path,'#f2e7c9',4.9*metre);
  }
  for(const r of [plazaRadius,plazaRadius*.8,plazaRadius*.52]){
    polygon(circle(...plazaCenter,r,32),'#ded4b4','#faf1d7',detail);
  }
  for(const layer of pitchLayers){
    if(layer.stroke)line(layer.path,layer.color,Math.max(.5,layer.stroke*metre));
    else polygon(layer.path,layer.color);
  }
  for(const layer of courts){
    if(layer.width)line(layer.path,layer.color,Math.max(.45,layer.width*metre));
    else polygon(layer.path,layer.color);
  }

  function roof(ring,[light,wall],lift){
    const points=ring.map(p=>project(...p));
    const top=points.map(([x,y])=>[x,y-lift]);
    shape(points.map(([x,y])=>[x+lift*.75,y+lift*.72]),'#54473d37');
    points.forEach((p,i)=>{
      const j=(i+1)%points.length;
      if(points[j][0]<p[0])return;
      shape([p,points[j],top[j],top[i]],wall);
    });
    shape(top,light,wall,.65*detail);
    if(metre>.9){
      ctx.save();
      ctx.clip();
      const xs=top.map(([x])=>x),ys=top.map(([,y])=>y);
      const low=Math.min(...ys),high=Math.max(...ys);
      const sheen=ctx.createLinearGradient(0,low,0,high);
      sheen.addColorStop(0,'#ffffff88');
      sheen.addColorStop(.38,'#ffffff05');
      sheen.addColorStop(1,'#6b4b341b');
      ctx.fillStyle=sheen;
      ctx.fillRect(Math.min(...xs),low,Math.max(...xs)-Math.min(...xs),high-low);
      ctx.restore();
    }
  }
  blocks.forEach((block,i)=>roof(mapBuildings[i],roofs[block.id]??['#e3d9c4','#a99a83'],Math.min(block.height??14,23)*metre*.19));
  roof(stand,['#a5cbd4','#6f9299'],2.4*detail);
  ctx.restore();
}
