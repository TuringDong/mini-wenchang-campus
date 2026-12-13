import { blocks } from '../core/layout.js';
import { mapPaths, toOverview, mapBuildings, mapOutline, mapPitches } from '../core/plan.js';
import { route, tours } from '../gameplay/routes.js';

export function drawMiniMap(mapCtx, position, tourId){
  const map=mapCtx.canvas;
  const w=map.width,h=map.height;
  const scale=Math.min((w-12)/300,(h-12)/388);
  const point=(x,z)=>{
    const [u,v]=toOverview(x,z);
    return [w*.5+u*scale,h*.5+v*scale];
  };
  mapCtx.clearRect(0,0,w,h);
  mapCtx.fillStyle='#eee9da';mapCtx.fillRect(0,0,w,h);
  function parcel(ring,color){
    mapCtx.beginPath();
    ring.forEach(([x,z],i)=>{const p=point(x,z);if(i)mapCtx.lineTo(...p);else mapCtx.moveTo(...p);});
    mapCtx.closePath();
    mapCtx.fillStyle=color;mapCtx.fill();
  }
  parcel(mapOutline,'#dce3c6');
  for(const path of mapPaths){
    mapCtx.beginPath();
    path.forEach(([x,z],i)=>i?mapCtx.lineTo(...point(x,z)):mapCtx.moveTo(...point(x,z)));
    mapCtx.strokeStyle='#fdfaf0';mapCtx.lineWidth=1.7;mapCtx.stroke();
  }
  mapPitches.forEach((p,i)=>parcel(p,i===0?'#75a870':'#619ca3'));
  mapBuildings.forEach((p,i)=>parcel(p,['hall','center','library'].includes(blocks[i].id)?'#b96c5d':'#ad9a85'));
  const tour=tours[tourId];
  const start=route.find(stop=>stop.id===tour.start);
  mapCtx.beginPath();
  [[start.x,start.z],...tour.points].forEach(([x,z],i)=>{const p=point(x,z);if(i)mapCtx.lineTo(...p);else mapCtx.moveTo(...p);});
  mapCtx.strokeStyle='#8a5137';mapCtx.setLineDash([3,2]);mapCtx.lineWidth=1.35;mapCtx.stroke();mapCtx.setLineDash([]);
  route.forEach(stop=>{
    mapCtx.beginPath();mapCtx.arc(...point(stop.x,stop.z),2.1,0,Math.PI*2);
    mapCtx.fillStyle='#89644d';mapCtx.fill();
  });
  const [x,y]=point(position.x,position.z);
  mapCtx.beginPath();mapCtx.arc(x,y,4.1,0,Math.PI*2);
  mapCtx.fillStyle='#376b63';mapCtx.fill();mapCtx.strokeStyle='#fff8e9';mapCtx.lineWidth=2;mapCtx.stroke();
}
