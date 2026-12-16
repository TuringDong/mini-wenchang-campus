import { addRailDetail } from '../rail-detail.js';
import * as THREE from '../../../../../../vendor/three/build/three.module.js';
import { high, toLocal } from '../../core/plan.js';
import batches from './mesh.js';

import { decode, tileMap } from '../facade.js';

// Web lighting has no outdoor shadow map. Recessed bays and the passage
// receive less sky light than the projecting parapet and stair glazing.
function shade(x, depth, h) {
  if (h < 3.5 && x > 18 && x < 53 && depth > 0 && depth < 17) {
    return 1 - .46 * Math.min(1, depth / 3, (17-depth) / 3);
  }
  const floor = (h + 3.56) % 3.65;
  if (floor < .08 || floor > 3.36 || h > 21.95) return 1;
  if (x > 14 && depth > 11 && depth < 15.65) return .43;
  if (x > 11 && x < 14.4 && depth > 16) return .61;
  if (x > 22 && x < 49 && depth > 2.5 && depth < 11) return .63;
  return 1;
}

export function createRixin() {
  const group = new THREE.Group();
  group.name = '日新楼';
  const [x,z] = toLocal([-150,68]);
  const [eastX,eastZ] = toLocal([-149,68]);
  group.position.set(x, high, z);
  group.rotation.y = Math.atan2(z-eastZ, eastX-x);
  for (const glass of [false, true, 'stair']) {
    const rails = [];
    // A repeated fourth corner encodes a triangle. Count before allocating
    // so mixed triangle/quad batches need neither growth nor trailing padding.
    const parts=[];
    let verticesNeeded=0,indicesNeeded=0;
    for(const [hex,pitch,isGlass,xyz,faces] of batches){
      if(isGlass!==glass)continue;
      const corners=decode(faces);
      for(let i=0;i<corners.length;i+=4){
        const triangle=corners[i+2]===corners[i+3];
        verticesNeeded+=triangle?3:4;
        indicesNeeded+=triangle?3:6;
      }
      parts.push({hex,pitch,xyz,corners});
    }
    const positions=new Float32Array(verticesNeeded*3),colors=new Float32Array(verticesNeeded*3);
    const uvs=glass?null:new Float32Array(verticesNeeded*2);
    const Index=verticesNeeded>65535?Uint32Array:Uint16Array;
    const indices=new Index(indicesNeeded);
    let vertex=0,index=0;
    const points = Array.from({length:4}, () => new THREE.Vector3());
    const normal = new THREE.Vector3(), edge = new THREE.Vector3();
    for (const {hex,pitch,xyz,corners} of parts) {
      const start=index;
      const vertices=decode(xyz);
      const color = new THREE.Color(hex);
      for (let i = 0; i < corners.length; i += 4) {
        for (let j=0; j<4; j++) {
          const v = 3*corners[i+j];
          points[j].set(vertices[v]/500-4, vertices[v+2]/1000-2, 10-vertices[v+1]/1000);
        }
        const first = vertex;
        const count = corners[i+2] === corners[i+3] ? 3 : 4;
        if (pitch) {
          normal.subVectors(points[1], points[0]).cross(edge.subVectors(points[2], points[0])).normalize();
        }
        for (let j=0; j<count; j++) {
          const {x,y,z} = points[j];
          const offset=3*vertex;
          positions[offset]=x; positions[offset+1]=y; positions[offset+2]=z;
          const tint=shade(x,-z,y);
          colors[offset]=color.r*tint; colors[offset+1]=color.g*tint; colors[offset+2]=color.b*tint;
          if(uvs){
            const flat=Math.abs(normal.y)>.75;
            uvs[2*vertex]=pitch?(flat || Math.abs(normal.z)>Math.abs(normal.x)?x:-z)/pitch:.5;
            uvs[2*vertex+1]=pitch?(flat?-z:y)/pitch:.5;
          }
          vertex++;
        }
        indices[index++]=first; indices[index++]=first+1; indices[index++]=first+2;
        if(count===4){
          indices[index++]=first; indices[index++]=first+2; indices[index++]=first+3;
        }
      }
      if (hex === '#c4cbd0' && !glass) rails.push([start, index]);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors,3));
    if (!glass) geometry.setAttribute('uv', new THREE.BufferAttribute(uvs,2));
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    geometry.computeVertexNormals();
    const material = new THREE.MeshLambertMaterial({
      vertexColors:true, side:THREE.DoubleSide, map:glass ? null : tileMap({joint:2,tone:194})
    });
    material.userData._disposableCampusMat = true;
    if (glass === 'stair') {
      material.transparent = true;
      material.opacity = .22;
      material.depthWrite = false;
      material.forceSinglePass = true;
    }
    if (glass) material.userData._isWindowGlass = true;
    const mesh = new THREE.Mesh(geometry,material);
    addRailDetail(mesh, rails);
    mesh.name = glass === 'stair' ? '日新楼·梯井玻璃' : glass ? '日新楼·窗玻璃' : '日新楼·外廊与架空层';
    group.add(mesh);
  }
  return group;
}
