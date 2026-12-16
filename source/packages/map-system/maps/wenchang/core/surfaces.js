import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { terrainElevation } from './plan.js';

// Batch faces by material across all landmarks, scoped to this world instance.
export function createSurfaces(root) {
  const batches=new Map();
  const fill=(points,color,detailed=false)=>{
    if(points.length<3)return;
    let batch=batches.get(color);
    if(!batch){batch={vertices:[]};batches.set(color,batch);}
    if(detailed)batch.sculpture=true;
    const data=batch.vertices;
    if(points.length===3 || points.length===4){
      data.push(...points[0],...points[1],...points[2]);
      if(points.length===4)data.push(...points[0],...points[2],...points[3]);
      return;
    }
    const xz=points.map(([x,_y,z])=>new THREE.Vector2(x,z));
    for(const face of THREE.ShapeUtils.triangulateShape(xz,[]))for(const i of face)data.push(...points[i]);
  };
  function floor(poly,color,offset=0,elevation=terrainElevation){
    fill(poly.map(([x,z])=>[x,elevation(x,z)+offset,z]),color);
  }
  function flush() {
    const meshes=new Map();
    for(const [color,batch] of batches){
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.vertices,3));
      geometry.computeVertexNormals();
      const material=new THREE.MeshStandardMaterial({color,roughness:.86,side:THREE.DoubleSide});
      material.userData._disposableCampusMat=true;
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name=batch.sculpture?'孔子像·石雕曲面':'文昌校区·材质';
      meshes.set(color,mesh);
      root.add(mesh);
    }
    batches.clear();
    return meshes;
  }
  return { fill, floor, flush };
}
