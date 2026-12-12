import * as THREE from '../../../../vendor/three/build/three.module.js';
import source from './scene-data.js';
import { toMuseum } from './museum-entrance.js';
import { circle, groundHeight, tau, toLocal, mapOutline, mapPaths, mapPitches } from './plan.js';
import { inside } from './collision.js';
import { route } from './routes.js';

function nearPath(x,z) {
  return mapPaths.some(path=>path.slice(1).some(([u,v],i)=>{
    const [a,b]=path[i], dx=u-a, dz=v-b;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a-t*dx,z-b-t*dz)<3.6;
  }));
}

export function buildTrees({ root, floor, footprints }) {
  const foliage=['#617944','#6a854c','#7b9558','#526e46','#8ca466'];
  const treeGeometry=new THREE.IcosahedronGeometry(1,1);
  const treeGroups=foliage.map(()=>[]);
  const trunkGroups=[];
  function addTree(x,z,r,h,seed){
    const y=groundHeight(x,z);
    trunkGroups.push([x,y+h*.31,z,r*.14,h*.66,r*.14]);
    floor(circle(x+.7,z+.53,r*.88,16),'#6e8055',.018);
    for(let i=0;i<7;i++){
      const a=i*tau/6+seed;
      const d=i===6?0:.48*r;
      treeGroups[(i+Math.floor(Math.abs(seed)*17))%foliage.length]
        .push([x+Math.cos(a)*d,y+h*(i===6?.92:.68+Math.sin(i*17)*.08),z+Math.sin(a)*d,
          r*.72,r*.74+(i===6?.42:0),r*.71]);
    }
  }
  const trunks=[];
  function plant(u,v,r,h,seed) {
    const [x,z]=toLocal([u,v]);
    const [along,front]=toMuseum(x,z);
    if(Math.abs(along)<16 && front>-8 && front<30) return;
    if(Math.abs(x)<18 && z>-35 && z<84) return;
    if(Math.hypot(u-51,v-94)<6 || (u>-48 && u<-17 && v>72 && v<98)) return;
    if(u<-100 && v>96 && v<116) return;
    if(u>-25 && u<23 && v>9 && v<45) return;
    if(!inside(mapOutline,x,z) || nearPath(x,z)) return;
    if(route.some(p=>Math.hypot(p.x-x,p.z-z)<6)) return;
    if(trunks.some(([a,b])=>Math.hypot(x-a,z-b)<4.6)) return;
    if(mapPitches.some(p=>inside(p,x,z)) || footprints.some(p=>inside(p,x,z))) return;
    trunks.push([x,z]);
    addTree(x,z,r,h,seed);
  }
  for(const object of source.objects){
    if(object.type==='tree')plant(object.x,object.y,object.r,object.h,object.seed);
  }
  // Approximate the visible canopy belts. Keep all courts, entrances, paths and
  // built footprints clear, including the relocated front row of courts.
  for(const [lo,hi,left,right] of [
    [-158,-130,-79,131],[-127,-54,-83,132],[-51,17,-132,-63],
    [26,90,-116,-32],[-34,87,59,135],[47,137,-30,58],
    [90,147,65,136],[-38,18,-4,7]
  ]){
    for(let u=lo;u<hi;u+=7) for(let v=left;v<right;v+=7){
      const seed=Math.sin(u*38+v*17);
      if(seed<-.42)continue;
      plant(u+seed*2,v+Math.sin(v+u)*2,2.6+.9*seed,6.5+1.6*seed,seed);
    }
  }
  for(const side of [-1,1])for(const z of [28,14,-1,-16]){
    addTree(side*(z===14?15.4:14.7),z,2.65,6.1,side+z*.16);
  }
  const dummy=new THREE.Object3D();
  function instances(geometry,color,rows){
    if(!rows.length)return;
    const material=new THREE.MeshStandardMaterial({color,roughness:1});
    material.userData._disposableCampusMat=true;
    const mesh=new THREE.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([x,y,z,sx,sy,sz],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);
      dummy.rotation.y=i*.34;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
    root.add(mesh);
  }
  foliage.forEach((color,i)=>instances(treeGeometry,color,treeGroups[i]));
  instances(new THREE.CylinderGeometry(.61,1,1,7),'#675a46',trunkGroups);
}
