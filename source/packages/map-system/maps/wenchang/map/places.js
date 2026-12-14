import { blocks, courtBanks } from '../core/layout.js';
import { mapBuildings, mapPitches, mapPaths } from '../core/plan.js';
import { inside } from '../core/collision.js';
import { route } from '../gameplay/routes.js';
import { distance } from './routing.js';

// Only semantic links belong here. Never store a second set of building
// positions, door coordinates, materials, or screen-space label offsets.
const entrances={
  'track-wing':'rixin', 'east-wing':'dorm', 'blue-hall':'canteen',
  courtyard:'heritage'
};
const groups={
  study:['hall','rixin','library','hall-side','far-wing'],
  life:['canteen','dorm','old-dorm','toilet'],
  sport:['field'], gate:['gate','south','stairs'],
  culture:['mingyue','plaza','statue','heritage','center']
};
export const categories={
  all:['全部','#295b50'], study:['教学','#3979a5'],life:['生活','#b47037'],
  sport:['运动','#008575'],culture:['人文','#b3534c'],gate:['出入口','#68649b'],
  other:['其他','#5a6c72'],room:['室内','#86603b'],pin:['标记','#c55329']
};

// Find a label point inside concave footprints, including L-shaped wings.
export function anchor(ring){
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const x0=Math.min(...xs),z0=Math.min(...zs);
  const w=Math.max(...xs)-x0,h=Math.max(...zs)-z0;
  let best={x:ring[0][0],z:ring[0][1]},score=-Infinity;
  for(let u=1;u<16;u++)for(let v=1;v<16;v++){
    const x=x0+w*u/16,z=z0+h*v/16;
    if(!inside(ring,x,z))continue;
    let d=Infinity;
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,e]=ring[(i+1)%ring.length];
      const dx=c-a,dz=e-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
    }
    const rank=d-.15*Math.hypot(x-x0-w/2,z-z0-h/2);
    if(rank>score){score=rank;best={x,z};}
  }
  return best;
}

export function createPlaces(rooms,source=blocks,rings=mapBuildings,stops=route){
  const entries=new Map();
  function add(id,block,ring,group){
    const stop=stops.find(s=>s.id===id);
    const category=group||Object.keys(groups).find(k=>groups[k].includes(id))||'other';
    entries.set(id,{id,block,ring,category,stop,name:block?.name??stop.name,
      anchor:ring?anchor(ring):{x:stop.x,z:stop.z},
      rooms:rooms.filter(r=>r.stop===id)});
  }
  source.forEach((block,i)=>add(entrances[block.id]||block.id,block,rings[i]));
  for(const stop of stops)if(!entries.has(stop.id))add(stop.id,null,stop.id==='field'?mapPitches[0]:null);
  courtBanks.forEach(({id,count},i)=>add('court-'+id,
    {name:'球场区 '+(i+1),id,description:count+' 片场地 · 选择导航可步行前往场边。'},mapPitches[i+1],'sport'));
  return [...entries.values()];
}

// An unregistered building has no surveyed entrance. Offer a reachable
// perimeter point near a path, never a teleport to the roof.
export function destination(place,blocked){
  const p=place.stop||place.anchor;
  if((place.stop||!place.ring)&&!blocked(p.x,p.z))return {x:p.x,z:p.z};
  if(!place.ring)return null;
  let best=null,cost=Infinity;
  const paths=mapPaths.flat();
  place.ring.forEach(([x,z],i)=>{
    const [u,v]=place.ring[(i+1)%place.ring.length],n=Math.ceil(Math.hypot(x-u,z-v)/2)||1;
    for(let j=0;j<n;j++)for(const d of [2,5]){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
      for(const q of [{x:a+d,z:b},{x:a-d,z:b},{x:a,z:b+d},{x:a,z:b-d}]){
        if(inside(place.ring,q.x,q.z)||blocked(q.x,q.z,.75))continue;
        const score=place.stop?distance(q,p):Math.min(...paths.map(([s,t])=>Math.hypot(q.x-s,q.z-t)))+d;
        if(score<cost){best=q;cost=score;}
      }
    }
  });
  return best;
}
