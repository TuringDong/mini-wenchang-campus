import * as THREE from '../../../../../../vendor/three/build/three.module.js';
import { high, toLocal } from '../../core/plan.js';
import batches from './mesh.js';

// Synchronous decoding keeps the source page, offline build and Node tests identical.
function unpack(data) {
  const bytes = atob(data);
  const words = new Uint16Array(bytes.length / 2);
  for (let i = 0; i < words.length; i++) {
    words[i] = bytes.charCodeAt(2*i) | (bytes.charCodeAt(2*i+1) << 8);
  }
  return words;
}

function tileGrid() {
  const size = 64;
  const texels = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    if (i % size < 2 || i < size * 2) texels.fill(194, i*4, i*4+3);
  }
  const map = new THREE.DataTexture(texels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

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
    const positions = [], colors = [], uvs = [], indices = [];
    const points = Array.from({length:4}, () => new THREE.Vector3());
    const normal = new THREE.Vector3(), edge = new THREE.Vector3();
    for (const [hex, pitch, isGlass, xyz, faces] of batches) {
      if (isGlass !== glass) continue;
      const vertices = unpack(xyz), corners = unpack(faces);
      const color = new THREE.Color(hex);
      for (let i = 0; i < corners.length; i += 4) {
        for (let j=0; j<4; j++) {
          const v = 3*corners[i+j];
          points[j].set(vertices[v]/500-4, vertices[v+2]/1000-2, 10-vertices[v+1]/1000);
        }
        const first = positions.length / 3;
        const count = corners[i+2] === corners[i+3] ? 3 : 4;
        if (pitch) {
          normal.subVectors(points[1], points[0]).cross(edge.subVectors(points[2], points[0])).normalize();
        }
        for (let j=0; j<count; j++) {
          const {x,y,z} = points[j];
          positions.push(x,y,z);
          const tint = shade(x,-z,y);
          colors.push(color.r*tint, color.g*tint, color.b*tint);
          if (pitch) {
            const flat = Math.abs(normal.y) > .75;
            uvs.push((flat || Math.abs(normal.z) > Math.abs(normal.x) ? x : -z)/pitch, (flat ? -z : y)/pitch);
          } else if (!glass) uvs.push(.5,.5);
        }
        indices.push(first, first+1, first+2);
        if (count === 4) indices.push(first, first+2, first+3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    if (!glass) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = new THREE.MeshLambertMaterial({
      vertexColors:true, side:THREE.DoubleSide, map:glass ? null : tileGrid()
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
    mesh.name = glass === 'stair' ? '日新楼·梯井玻璃' : glass ? '日新楼·窗玻璃' : '日新楼·外廊与架空层';
    group.add(mesh);
  }
  return group;
}
