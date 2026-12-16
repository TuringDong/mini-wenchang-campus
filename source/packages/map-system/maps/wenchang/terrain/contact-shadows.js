import * as THREE from '../../../../../vendor/three/build/three.module.js';

// One planar mask for all ground materials. Only indirect light is reduced.
// Stamp a soft kernel along the perimeter, never across an open passage.
export function contactMask(rings){
  const density=4, radius=5;
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const ring of rings)for(const [x,z] of ring){
    left=Math.min(left,x); right=Math.max(right,x);
    top=Math.min(top,z); bottom=Math.max(bottom,z);
  }
  const pad=radius+2;
  const width=Math.ceil((right-left)*density)+2*pad+1;
  const height=Math.ceil((bottom-top)*density)+2*pad+1;
  // Three samples AO from red. A white border also covers clamped UVs.
  const data=new Uint8Array(width*height).fill(255);
  for(const ring of rings){
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*density));
      for(let j=0;j<=steps;j++){
        const cx=(x-left+(u-x)*j/steps)*density+pad;
        const cy=(z-top+(v-z)*j/steps)*density+pad;
        for(let y=Math.ceil(cy-radius);y<=cy+radius;y++){
          for(let k=Math.ceil(cx-radius);k<=cx+radius;k++){
            const d2=(k-cx)**2+(y-cy)**2;
            if(d2>=radius*radius)continue;
            const falloff=1-Math.sqrt(d2)/radius;
            const index=y*width+k;
            data[index]=Math.min(data[index],255-222*falloff*falloff);
          }
        }
      }
    }
  }
  return {data,width,height,uv:(x,z)=>[
    ((x-left)*density+pad+.5)/width,((z-top)*density+pad+.5)/height
  ]};
}

export function applyContactShadows(root,turf,rings){
  if(!rings.length)return;
  const {data,width,height,uv}=contactMask(rings);
  const map=new THREE.DataTexture(data,width,height,THREE.RedFormat);
  map.channel=1;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  for(const mesh of root.children){
    if(mesh!==turf && mesh.name!=='文昌校区·地面铺装')continue;
    const p=mesh.geometry.attributes.position;
    const coords=new Float32Array(2*p.count);
    for(let i=0;i<p.count;i++)coords.set(uv(p.getX(i),p.getZ(i)),2*i);
    mesh.geometry.setAttribute('uv1',new THREE.BufferAttribute(coords,2));
    mesh.material.aoMap=map;
  }
}
