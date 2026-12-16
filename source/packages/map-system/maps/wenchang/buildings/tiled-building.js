import { addRailDetail } from './rail-detail.js';
import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { high, toLocal } from '../core/plan.js';

import { decode, tileMap, wordCount } from './facade.js';

export function createTiledBuilding(name,batches,origin,right,shadeAt,{
  pitch=[.1,.1], tileName='tile', railNames=['steel','bar'], pattern, body='主体'
}={}){
  const building=new THREE.Group();
  building.name=name;
  const [x,z]=toLocal(origin);
  const [rightX,rightZ]=toLocal(right);
  building.position.set(x,high,z);
  building.rotation.y=Math.atan2(z-rightZ,rightX-x);

  // Split triangle corners to retain the sharp reveals of window frames and ledges.
  for(const glass of [false,true]){
    const parts=batches.filter(([kind])=>['glass','light','shade'].includes(kind)===glass);
    const count=parts.reduce((n,part)=>n+wordCount(part[3]),0);
    const points=new Float32Array(count*3),colors=new Float32Array(count*3);
    const uvs=glass?null:new Float32Array(count*2),rails=[];
    let first=0;
    for(const [name,rgb,xyz,faces] of parts){
      const coords=decode(xyz,true),ids=decode(faces);
      const tile=name==='brick'||name===tileName;
      if(railNames.includes(name))rails.push([first,first+ids.length]);
      for(let k=0;k<ids.length;k+=3){
        let alongX=true;
        if(tile){
          const a=3*ids[k],b=3*ids[k+1],c=3*ids[k+2];
          const dx=Math.max(coords[a],coords[b],coords[c])-Math.min(coords[a],coords[b],coords[c]);
          const dz=Math.max(coords[a+2],coords[b+2],coords[c+2])-Math.min(coords[a+2],coords[b+2],coords[c+2]);
          alongX=dx>=dz;
        }
        for(let j=k;j<k+3;j++){
          const i=ids[j]*3,offset=(first+j)*3;
          const x=coords[i]/1000,y=coords[i+1]/1000,z=coords[i+2]/1000;
          points[offset]=x; points[offset+1]=y; points[offset+2]=z;
          if(uvs){
            uvs[(first+j)*2]=tile?(alongX?x:z)/pitch[0]:.25;
            uvs[(first+j)*2+1]=tile?y/pitch[1]:.25;
          }
          const shade=shadeAt(x,y,z);
          colors[offset]=rgb[0]*shade; colors[offset+1]=rgb[1]*shade; colors[offset+2]=rgb[2]*shade;
        }
      }
      first+=ids.length;
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    if(!glass)geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
    geometry.computeVertexNormals();
    const material=new THREE.MeshLambertMaterial({map:glass?null:tileMap(pattern),vertexColors:true,side:THREE.DoubleSide});
    material.userData._disposableCampusMat=true;
    if(glass)material.userData._isWindowGlass=true;
    const mesh=new THREE.Mesh(geometry,material);
    addRailDetail(mesh,rails);
    mesh.name=name+(glass?'·窗玻璃':'·'+body);
    building.add(mesh);
  }
  return building;
}
