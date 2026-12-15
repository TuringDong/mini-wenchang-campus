import { paintAerialBase } from './aerial-map-art.js';
import { blocks } from '../core/layout.js';
import { mapBuildings, mapOutline, toLocal, toOverview } from '../core/plan.js';
import { route, tours } from '../gameplay/routes.js';

const boundary=mapOutline.map(([x,z])=>toOverview(x,z));
const horizontal=boundary.map(([x])=>x), vertical=boundary.map(([,z])=>z);
const left=Math.min(...horizontal), right=Math.max(...horizontal);
const top=Math.min(...vertical), bottom=Math.max(...vertical);

export function mapProjection(width,height,padding){
  const scale=Math.min((width-2*padding)/(right-left),(height-2*padding)/(bottom-top));
  return (x,z)=>{
    const [u,v]=toOverview(x,z);
    return [width/2+(u-(left+right)/2)*scale,height/2+(v-(top+bottom)/2)*scale];
  };
}

const labelsByBuilding=[
  ['hall','紫光楼'],['center','紫薇花活动中心','活动中心'],['track-wing','日新楼'],
  ['courtyard','爨文化博物馆','博物馆'],['library','图书馆'],['far-wing','艺术楼'],
  ['west-wing','逸夫楼'],['arc','行政楼'],['blue-hall','食堂'],['east-wing','宿舍'],
  ['old-dorm','老宿舍'],
];
const labels=labelsByBuilding.map(([id,name,short=name])=>{
  const ring=mapBuildings[blocks.findIndex(b=>b.id===id)];
  const [x,z]=ring.reduce(([a,b],[c,d])=>[a+c/ring.length,b+d/ring.length],[0,0]);
  return {name,short,x,z};
});
const trackCenter=toLocal([-89,-17]);
labels.unshift({name:'田径场',short:'田径场',x:trackCenter[0],z:trackCenter[1]});
for(const id of ['stand','mingyue','plaza','gate','south']){
  const place=route.find(stop=>stop.id===id);
  labels.push({...place,short:place.name});
}

const northOrigin=toLocal([0,0]), northPoint=toLocal([0,-1]);
const north=[northPoint[0]-northOrigin[0],northPoint[1]-northOrigin[1]];
const maps=new WeakMap();

export function campusMapPadding(expanded){return expanded?54:19;}

function arrow(ctx,x,y,angle,size,color){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0,-size);
  ctx.lineTo(size*.66,size*.70);
  ctx.lineTo(0,size*.41);
  ctx.lineTo(-size*.66,size*.70);
  ctx.closePath();
  ctx.fillStyle=color;
  ctx.strokeStyle='#fffdf2';
  ctx.lineWidth=size*.30;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

function drawLabels(ctx,project,position,expanded){
  const {width,height}=ctx.canvas;
  const size=22;
  const spacing=expanded?4:3;
  const [px,py]=project(position.x,position.z);
  const boxes=[{x:px-14,y:py-14,w:28,h:28},{x:width-57,y:0,w:57,h:61}];
  const ordered=expanded?labels:[...labels].sort((a,b)=>
    Math.hypot(a.x-position.x,a.z-position.z)-Math.hypot(b.x-position.x,b.z-position.z)).slice(0,3);
  if(expanded){
    for(const place of route){
      const [x,y]=project(place.x,place.z);
      boxes.push({x:x-9,y:y-9,w:18,h:18});
    }
  }
  ctx.font=`700 ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  for(const place of ordered){
    const label=expanded?place.name:place.short;
    const w=ctx.measureText(label).width+12,h=size+8;
    const [x,y]=project(place.x,place.z);
    const offsets=[[0,-h*.95],[0,h*.95],[-w/2-14,0],[w/2+14,0],
      [-w/3,-h*1.6],[w/3,-h*1.6],[-w/3,h*1.6],[w/3,h*1.6],[0,-h*2.14],[0,h*2.14],[-w/2-18,-h*1.5],[w/2+18,h*1.5],[0,0]];
    const box=offsets.map(([dx,dy])=>({
      x:Math.max(5,Math.min(width-w-5,x+dx-w/2)),
      y:Math.max(5,Math.min(height-h-5,y+dy-h/2)),w,h,
    })).find(candidate=>!boxes.some(other=>intersects(candidate,other)));
    if(!box)continue;
    boxes.push({x:box.x-spacing,y:box.y-spacing,w:w+2*spacing,h:h+2*spacing});
    const nearX=Math.max(box.x,Math.min(x,box.x+w));
    const nearY=Math.max(box.y,Math.min(y,box.y+h));
    if(expanded&&Math.hypot(nearX-x,nearY-y)>3){
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(nearX,nearY);
      ctx.strokeStyle='#5d6958ac';
      ctx.lineWidth=1.35;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(box.x,box.y,w,h,expanded?6:5);
    ctx.fillStyle=expanded?'#fffcf0ed':'#fffdf3f2';
    ctx.fill();
    ctx.strokeStyle='#75806b55';
    ctx.lineWidth=1;
    ctx.stroke();
    ctx.fillStyle='#334635';
    ctx.fillText(label,box.x+w/2,box.y+h/2+.5);
  }
}

export function drawMiniMap(ctx,position,tourId,{ facing=0, expanded=false }={}){
  const {width,height}=ctx.canvas;
  const project=mapProjection(width,height,campusMapPadding(expanded));
  const scale=expanded?2.6:1.7;
  let base=maps.get(ctx.canvas);
  if(!base||base.width!==width||base.height!==height){
    base=document.createElement('canvas');
    base.width=width;
    base.height=height;
    paintAerialBase(base.getContext('2d'),project);
    maps.set(ctx.canvas,base);
  }
  ctx.drawImage(base,0,0);
  const tour=tours[tourId];
  const start=route.find(stop=>stop.id===tour.start);
  ctx.beginPath();
  [[start.x,start.z],...tour.points].forEach(([x,z],i)=>i?ctx.lineTo(...project(x,z)):ctx.moveTo(...project(x,z)));
  ctx.strokeStyle='#a66542ba';
  ctx.setLineDash([3*scale,2*scale]);
  ctx.lineWidth=1.3*scale;
  ctx.lineCap='round';
  ctx.stroke();
  ctx.setLineDash([]);
  drawLabels(ctx,project,position,expanded);
  const angle=(x,z,dx,dz)=>{
    const [u,v]=project(x,z),[a,b]=project(x+dx,z+dz);
    return Math.atan2(a-u,v-b);
  };
  const [x,y]=project(position.x,position.z);
  arrow(ctx,x,y,angle(position.x,position.z,Math.sin(facing),Math.cos(facing)),6*scale,'#137266');
  arrow(ctx,width-11*scale,20*scale,angle(0,0,...north),4.3*scale,'#42534a');
  ctx.fillStyle='#37483f';
  ctx.font=`700 ${9*scale}px sans-serif`;
  ctx.textAlign='center';
  ctx.fillText('北',width-11*scale,9*scale);
}
