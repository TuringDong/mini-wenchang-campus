import * as THREE from '../../../../vendor/three/build/three.module.js';
import source from './scene-data.js';
import { toMuseum } from './museum-entrance.js';
import { circle, groundHeight, tau, toLocal } from './plan.js';

export function buildTrees({ root, floor }) {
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
  for(const object of source.objects){
    if(object.type!=='tree')continue;
    const [x,z]=toLocal([object.x,object.y]);
    const [along,front]=toMuseum(x,z);
    if(Math.abs(along)<15.7&&front>1.65&&front<30)continue;
    if(Math.abs(x)<12.0&&z>-23&&z<80)continue;
    addTree(x,z,object.r,object.h,object.seed);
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
