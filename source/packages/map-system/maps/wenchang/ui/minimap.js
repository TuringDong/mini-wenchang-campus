import { blocks } from '../core/layout.js';
import { mapPaths, toLocal, toOverview, mapBuildings, mapOutline, mapPitches } from '../core/plan.js';
import { route, tours } from '../gameplay/routes.js';

const projectedOutline=mapOutline.map(([x,z])=>toOverview(x,z));
const horizontal=projectedOutline.map(([x])=>x);
const vertical=projectedOutline.map(([,z])=>z);
const left=Math.min(...horizontal), right=Math.max(...horizontal);
const top=Math.min(...vertical), bottom=Math.max(...vertical);

export function mapProjection(width,height,padding){
  const scale=Math.min((width-2*padding)/(right-left),(height-2*padding)/(bottom-top));
  return (x,z)=>{
    const [u,v]=toOverview(x,z);
    return [width/2+(u-(left+right)/2)*scale,height/2+(v-(top+bottom)/2)*scale];
  };
}

const northOrigin=toLocal([0,0]);
const northPoint=toLocal([0,-1]);
const north=[northPoint[0]-northOrigin[0],northPoint[1]-northOrigin[1]];

function triangle(ctx,x,y,heading,size,fill){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(heading);
  ctx.beginPath();
  ctx.moveTo(0,-size);
  ctx.lineTo(size*.64,size*.62);
  ctx.lineTo(0,size*.29);
  ctx.lineTo(-size*.64,size*.62);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.strokeStyle='#fffaf0';
  ctx.lineWidth=Math.max(1,size*.25);
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

export function drawMiniMap(ctx, position, tourId,{ facing=0, expanded=false }={}){
  const {width,height}=ctx.canvas;
  const point=mapProjection(width,height,expanded?37:9);
  const unit=expanded?2:1;
  const heading=(x,z,dx,dz)=>{
    const [u,v]=point(x,z);
    const [a,b]=point(x+dx,z+dz);
    return Math.atan2(a-u,v-b);
  };
  function trace(points){
    ctx.beginPath();
    points.forEach(([x,z],i)=>i?ctx.lineTo(...point(x,z)):ctx.moveTo(...point(x,z)));
  }
  function parcel(ring,color){
    trace(ring);
    ctx.closePath();
    ctx.fillStyle=color;
    ctx.fill();
  }

  ctx.fillStyle='#eee9da';
  ctx.fillRect(0,0,width,height);
  parcel(mapOutline,'#dce3c6');
  for(const path of mapPaths){
    trace(path);
    ctx.strokeStyle='#fdfaf0';
    ctx.lineWidth=1.7*unit;
    ctx.stroke();
  }
  mapPitches.forEach((p,i)=>parcel(p,i===0?'#75a870':'#619ca3'));
  mapBuildings.forEach((p,i)=>parcel(p,['hall','center','library'].includes(blocks[i].id)?'#b96c5d':'#ad9a85'));
  const tour=tours[tourId];
  const start=route.find(stop=>stop.id===tour.start);
  trace([[start.x,start.z],...tour.points]);
  ctx.strokeStyle='#8a5137';
  ctx.setLineDash([3*unit,2*unit]);
  ctx.lineWidth=1.35*unit;
  ctx.stroke();
  ctx.setLineDash([]);
  if(!expanded){
    for(const stop of route){
      ctx.beginPath();
      ctx.arc(...point(stop.x,stop.z),2.1,0,Math.PI*2);
      ctx.fillStyle='#89644d';
      ctx.fill();
    }
  }
  const [x,y]=point(position.x,position.z);
  triangle(ctx,x,y,heading(position.x,position.z,Math.sin(facing),Math.cos(facing)),5.9*unit,'#176865');
  triangle(ctx,width-13*unit,23*unit,heading(0,0,...north),4.5*unit,'#414d41');
  ctx.fillStyle='#414d41';
  ctx.font= `bold ${9*unit}px sans-serif`;
  ctx.textAlign='center';
  ctx.fillText('北',width-13*unit,14*unit);
}
