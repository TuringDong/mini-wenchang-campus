// One metre graph, compiled lazily from the current walking world. Prefer
// paths and known tours, but allow a shortcut across open ground.
import { mapPaths } from '../core/plan.js';
import { route, tours } from '../gameplay/routes.js';

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const lengthOf=path=>path.slice(1).reduce((d,p,i)=>d+distance(path[i],p),0);
export function tourPath(id){
  const t=tours[id], start=route.find(s=>s.id===t.start);
  return [start,...t.points.map(([x,z])=>({x,z}))];
}

function push(heap,item){
  let i=heap.length;
  while(i>0){
    const parent=(i-1)>>1;
    if(heap[parent].f<=item.f)break;
    heap[i]=heap[parent];i=parent;
  }
  heap[i]=item;
}
function pop(heap){
  const head=heap[0],end=heap.pop();
  if(heap.length){
    let i=0;
    while(i*2+1<heap.length){
      let j=i*2+1;
      if(heap[j+1]?.f<heap[j].f)j++;
      if(heap[j].f>=end.f)break;
      heap[i]=heap[j];i=j;
    }
    heap[i]=end;
  }
  return head;
}

export function createPlanner(world){
  const {minX,minZ,maxX,maxZ}=world.bounds;
  const width=maxX-minX+1, size=width*(maxZ-minZ+1);
  const index=(x,z)=>(z-minZ)*width+x-minX;
  const inBounds=(x,z)=>x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ;
  const cells=new Map(), key=(x,z)=>Math.floor(x/4)*65536+Math.floor(z/4);
  // PlayerController also rejects expanded 1.8 m collider boxes, even where
  // an exact footprint leaves a thin strip free.
  for(const b of world.colliders){
    for(let x=b.minX-1;x<b.maxX+5;x+=4)for(let z=b.minZ-1;z<b.maxZ+5;z+=4){
      const id=key(x,z);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(b);
    }
  }
  function blocked(x,z,r=.32){
    if(!inBounds(x,z))return true;
    const boxes=cells.get(key(x,z));
    if(boxes)for(const b of boxes){
      if(x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ)return true;
    }
    return world.isBlocked(x,z,r);
  }
  const costs=new Uint8Array(size).fill(22), free=new Int8Array(size);
  function mark(a,b,radius,value){
    const n=Math.ceil(distance(a,b))||1;
    for(let i=0;i<=n;i++){
      const x=Math.round(a.x+(b.x-a.x)*i/n),z=Math.round(a.z+(b.z-a.z)*i/n);
      for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
        const u=x+dx,v=z+dz;
        if(!inBounds(u,v))continue;
        const k=index(u,v);
        costs[k]=Math.min(costs[k],value+Math.abs(dx)+Math.abs(dz));
      }
    }
  }
  for(const path of mapPaths)for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1], [u,v]=path[i];
    mark({x,z},{x:u,z:v},2,10);
  }
  for(const id of Object.keys(tours)){
    const path=tourPath(id);
    for(let i=1;i<path.length;i++)mark(path[i-1],path[i],1,11);
  }
  function clear(a,b,r=.5){
    const n=Math.ceil(distance(a,b)*6)||1;
    for(let i=0;i<=n;i++){
      if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false;
    }
    return true;
  }
  function nearest(p){
    const near=[];
    for(let x=Math.round(p.x)-3;x<=Math.round(p.x)+3;x++)
      for(let z=Math.round(p.z)-3;z<=Math.round(p.z)+3;z++)near.push({x,z});
    return near.sort((a,b)=>distance(a,p)-distance(b,p))
      .find(q=>!blocked(q.x,q.z,.6)&&clear(p,q,.30));
  }
  function plan(start,end){
    if(blocked(start.x,start.z,.30)||blocked(end.x,end.z,.30))return null;
    if(distance(start,end)<5&&clear(start,end,.30))return [start,end];
    const a=nearest(start),b=nearest(end);
    if(!a||!b)return null;
    const src=index(a.x,a.z),dst=index(b.x,b.z);
    const prev=new Int32Array(size),cost=new Float64Array(size).fill(Infinity);
    const heap=[{...a,k:src,g:0,f:0}];
    cost[src]=0;
    while(heap.length){
      const p=pop(heap);
      if(p.g!==cost[p.k])continue;
      if(p.k===dst){
        const path=[];
        for(let k=dst;;k=prev[k]){
          path.push({x:minX+k%width,z:minZ+Math.floor(k/width)});
          if(k===src)break;
        }
        path.reverse();
        // Only smooth within a short horizon to keep the route on paths.
        const result=[start];
        for(let i=0;i<path.length;){
          let j=Math.min(i+14,path.length-1);
          const last=result[result.length-1];
          while(j>i&&!clear(last,path[j]))j--;
          if(!clear(last,path[j],.30))return null;
          if(distance(last,path[j])>.001)result.push(path[j]);
          i=j+1;
        }
        result.push(end);
        return result;
      }
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
        const x=p.x+dx,z=p.z+dz;
        if(!inBounds(x,z))continue;
        const k=index(x,z);
        const g=p.g+costs[k]*(dx&&dz?Math.SQRT2:1);
        if(cost[k]<=g)continue;
        if(!free[k])free[k]=blocked(x,z,.61)?-1:1;
        if(free[k]<0||blocked(x-dx*.5,z-dz*.5,.56))continue;
        cost[k]=g;prev[k]=p.k;
        push(heap,{x,z,k,g,f:g+10*Math.hypot(x-b.x,z-b.z)});
      }
    }
    return null;
  }
  return {plan,blocked};
}
