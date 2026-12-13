import * as THREE from '../../../../../vendor/three/build/three.module.js';

// A small static occupancy grid for indirect shadowing at wall junctions,
// between seats and under furniture. Mip levels represent wider neighbourhoods.
// Rooms are axis-aligned, so the bounding boxes suffice at this resolution.
export function roomOcclusion(scene,width,depth){
  const cells=16;
  const nx=Math.ceil(width*cells)+8,ny=88,nz=Math.ceil(depth*cells)+8;
  const scale=new THREE.Vector3(cells/nx,cells/ny,cells/nz);
  const offset=new THREE.Vector3(.5,4/ny,.5);
  const data=new Uint8Array(nx*ny*nz);
  const bounds=new THREE.Box3(),matrix=new THREE.Matrix4();
  const materials=new Set();
  scene.updateMatrixWorld(true);
  for(const mesh of scene.children){
    if(!mesh.material?.isMeshStandardMaterial||mesh.material.transparent)continue;
    materials.add(mesh.material);
    if(mesh.geometry.type==='PlaneGeometry')continue;
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<(mesh.count??1);i++){
      if(mesh.isInstancedMesh){
        mesh.getMatrixAt(i,matrix);
        matrix.premultiply(mesh.matrixWorld);
      }else matrix.copy(mesh.matrixWorld);
      bounds.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
      const {min,max}=bounds;
      for(const p of [min,max]){
        p.multiplyScalar(cells);
        p.x+=nx/2;p.y+=4;p.z+=nz/2;
      }
      if(Math.min(max.x-min.x,max.y-min.y,max.z-min.z)<.32)continue;
      const x0=Math.max(0,Math.floor(min.x)),x1=Math.min(nx,Math.ceil(max.x));
      for(let z=Math.max(0,Math.floor(min.z));z<Math.min(nz,max.z);z++){
        for(let y=Math.max(0,Math.floor(min.y));y<Math.min(ny,max.y);y++){
          const base=(z*ny+y)*nx;
          data.fill(255,base+x0,base+x1);
        }
      }
    }
  }
  const volume=new THREE.Data3DTexture(data,nx,ny,nz);
  volume.format=THREE.RedFormat;
  volume.generateMipmaps=true;
  volume.magFilter=THREE.LinearFilter;
  volume.minFilter=THREE.LinearMipmapLinearFilter;
  volume.needsUpdate=true;

  // A single program variant per standard material feature set. Vary the
  // grain origin per instance without duplicating textures or splitting batches.
  for(const material of materials){
    material.customProgramCacheKey=()=>'wenchang-room-ao';
    material.onBeforeCompile=shader=>{
      shader.uniforms.roomVolume={value:volume};
      shader.uniforms.gridScale={value:scale};
      shader.uniforms.gridOffset={value:offset};
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #if defined(USE_INSTANCING) && defined(USE_ROUGHNESSMAP)
          vec3 origin = instanceMatrix[3].xyz;
          vec2 offsetUV = origin.xz * vec2(.71,.37) + origin.y * vec2(.49,.93);
          vMapUv += offsetUV;
          vBumpMapUv += offsetUV;
          vRoughnessMapUv += offsetUV;
        #endif
      `);
      shader.fragmentShader=`
        uniform highp sampler3D roomVolume;
        uniform vec3 gridScale, gridOffset;
      `+shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        vec3 grid = (cameraPosition - vViewPosition * mat3(viewMatrix)) * gridScale + gridOffset;
        vec3 axis = (nonPerturbedNormal * mat3(viewMatrix)) * gridScale;
        float covered = .45 * textureLod(roomVolume, grid + axis * .10, .55).r
                      + .37 * textureLod(roomVolume, grid + axis * .21, 1.75).r
                      + .32 * textureLod(roomVolume, grid + axis * .41, 2.8).r;
        float visibility = max(.30, 1.0 - 1.12 * covered);
        reflectedLight.indirectDiffuse *= visibility;
        reflectedLight.indirectSpecular *= visibility;
        reflectedLight.directDiffuse *= mix(.77, 1.0, visibility);
      `);
    };
  }
  return volume;
}
