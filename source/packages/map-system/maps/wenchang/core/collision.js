import { bounds, mapOutline } from './plan.js';

export function inside(ring,x,z) {
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[i],[bx,bz]=ring[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
  }
  return hit;
}

export function createCollision(footprints) {
  const colliders=[];
  for(const ring of footprints){
    const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
    const x0=Math.max(bounds.minX,Math.min(...xs)),x1=Math.min(bounds.maxX,Math.max(...xs));
    const z0=Math.max(bounds.minZ,Math.min(...zs)),z1=Math.min(bounds.maxZ,Math.max(...zs));
    if(x1<=x0||z1<=z0)continue;
    const step=1.8;
    for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step){
      const maxX=Math.min(x+step,x1),maxZ=Math.min(z+step,z1);
      if(inside(ring,(x+maxX)*.5,(z+maxZ)*.5))colliders.push({minX:x,maxX,minZ:z,maxZ});
    }
  }
  function isObstructed(x,z,r=.32){
    return [[0,0],[r,0],[-r,0],[0,r],[0,-r]]
      .some(([dx,dz])=>footprints.some(p=>inside(p,x+dx,z+dz)));
  }
  function isBlocked(x,z,r=.32){
    for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){
      if(!inside(mapOutline,x+dx,z+dz)&&!(Math.abs(x+dx)<24&&z+dz>=58&&z+dz<=bounds.maxZ))return true;
    }
    return isObstructed(x,z,r);
  }
  return { colliders, isBlocked, isObstructed };
}
