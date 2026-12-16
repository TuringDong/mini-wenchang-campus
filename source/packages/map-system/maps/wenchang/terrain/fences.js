import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { courtBanks, track } from '../core/layout.js';
import { toLocal, terrainElevation } from '../core/plan.js';

// The last edge is the east straight. Keep estimated access paths aligned
// with the actual openings when the running track is adjusted.
const rim=track.map(([u,v])=>[-90+(u+90)*1.032,v+(v>0 ? .32 : -.7)]);
const [start,end]=[rim.at(-1),rim[0]];
function eastPoint(v) {
  return [start[0]+(v-start[1])*(end[0]-start[0])/(end[1]-start[1]),v];
}
export const trackGates=[-37,-2].map(v=>{
  const [u]=eastPoint(v);
  return {
    posts:[eastPoint(v-1.5),eastPoint(v+1.5)],
    approach:[[-42.5,v],[u-1.5,v]],
    pavement:2.2, total:2.6,
  };
});

// Keep the fence outside the playable markings. Breaks are walkway estimates.
export function buildFences({ root, fill, footprints, walls }) {
  const positions=[],uvs=[];
  function span(a,b,h) {
    const dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy);
    const point=(d,offset=0)=>toLocal([a[0]+(dx*d-dy*offset)/len,a[1]+(dy*d+dx*offset)/len]);
    footprints.push([point(0,-.09),point(len,-.09),point(len,.09),point(0,.09)]);
    function corner(d,y) {
      const [x,z]=point(d);
      return [x,terrainElevation(x,z)+y,z];
    }
    function strip(start,end,low,high,color) {
      fill([corner(start,low),corner(end,low),corner(end,high),corner(start,high)],color);
    }
    const bays=Math.ceil(len/3);
    for(let i=0;i<bays;i++){
      const d=i*len/bays;
      strip(d,d+.095,0,h+.1,'#15513f');
    }
    // One panel per span. Keep posts solid and let mipmaps average wire
    // coverage instead of rasterizing hundreds of subpixel strips.
    for(const [d,y] of [[0,.1],[len,.1],[len,h-.06],[0,.1],[len,h-.06],[0,h-.06]]){
      positions.push(...corner(d,y));
      uvs.push(d/len*bays*10,(y-.14)/.29);
    }
    strip(0,len,h-.06,h,'#15513f');
  }
  function fence(ring,h,gaps){
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length];
      const lerp=t=>a.map((x,j)=>x+(b[j]-x)*t);
      if(!gaps[i])return span(a,b,h);
      const [start,end]=gaps[i];
      if(start>0)span(a,lerp(start),h);
      if(end<1)span(lerp(end),b,h);
    });
  }
  const courts=courtBanks.find(bank=>bank.id==='east').ring;
  fence(courts.map(([u,v])=>[49+(u-49)*1.035,-42+(v+42)*1.05]),4,
    {0:[.41,.49],3:[.09,.22]});
  // Keep the west side open in front of the art building. The two narrow
  // breaks in the long east straight flank the existing west-facing seats.

  function gatePost([u,v],height){
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>toLocal([u+.12*x,v+.12*y]));
    walls(ring,0,height,{wall:'#175c49',roof:'#bfcac4'});
    footprints.push(ring);
  }
  // Leave the frontage of the art building open all the way to the north wall.
  for(const i of [4,6,20,22,25,33])gatePost(rim[i],2.68);
  rim.forEach((a,i)=>{
    const b=rim[(i+1)%rim.length];
    if(i===rim.length-1){
      let previous=a;
      for(const {posts:[left,right]} of trackGates){
        span(previous,left,2.5);
        gatePost(left,2.62);
        gatePost(right,2.62);
        previous=right;
      }
      span(previous,b,2.5);
    } else if(i>=33 && i<42){
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const dx=(b[1]-a[1])*.14/len,dy=(a[0]-b[0])*.14/len;
      const ring=[[a[0]+dx,a[1]+dy],[b[0]+dx,b[1]+dy],
        [b[0]-dx,b[1]-dy],[a[0]-dx,a[1]-dy]].map(toLocal);
      walls(ring,0,2,{wall:'#c6c2b6',roof:'#727976'});
      footprints.push(ring);
    } else if(!(i>=4&&i<6 || i>=20&&i<22 || i>=25&&i<33)){
      span(a,b,2.5);
    }
  });
  const data=new Uint8Array(64*64*4).fill(255);
  for(let i=0;i<64*64;i++)data[i*4+3]=(i%64<3 || i<64*3) ? 255 : 0;
  const map=new THREE.DataTexture(data,64,64);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  const material=new THREE.MeshLambertMaterial({
    color:'#387c61',map,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  });
  material.forceSinglePass=true;
  material.userData._disposableCampusMat=true;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  const net=new THREE.Mesh(geometry,material);
  net.name='球场围网';
  root.add(net);
}
