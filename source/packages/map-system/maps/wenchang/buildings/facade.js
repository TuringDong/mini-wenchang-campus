import * as THREE from '../../../../../vendor/three/build/three.module.js';

// Number of little-endian 16-bit words in a padded Base64 batch.
export function wordCount(data){
  const padding=data.endsWith('==')?2:data.endsWith('=')?1:0;
  return (data.length/4*3-padding)/2;
}

const littleEndian=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
export function decode(data,signed=false){
  if(littleEndian && Uint8Array.fromBase64){
    const bytes=Uint8Array.fromBase64(data);
    const Words=signed?Int16Array:Uint16Array;
    return new Words(bytes.buffer,bytes.byteOffset,bytes.length/2);
  }
  const raw=atob(data);
  const values=signed ? new Int16Array(raw.length/2) : new Uint16Array(raw.length/2);
  for(let i=0;i<values.length;i++)values[i]=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
  return values;
}

// Stagger the second course by half a brick on the art building.
export function tileMap({joint=3,tone=192,stagger=false}={}){
  const data=new Uint8Array(64*64*4).fill(255);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=(64*y+x)*4;
    const seam=stagger ? y%32<joint || (x+(y<32?0:32))%64<joint : y<joint || x<joint;
    if(seam)data.fill(tone,i,i+3);
  }
  const map=new THREE.DataTexture(data,64,64);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Pack after normals and occlusion are computed. Positions and UVs stay
// full precision. Preserve HDR colors if a future facade uses them.
export function packFacade(g){
  const {normal,color}=g.attributes;
  const normals=new Int16Array(normal.array.length);
  const colors=new Uint16Array(color.array.length);
  let inRange=true;
  for(let i=0;i<normals.length;i++){
    normals[i]=Math.round(Math.max(-1,Math.min(1,normal.array[i]))*32767);
    const value=color.array[i];
    if(!(value>=0 && value<=1))inRange=false;
    colors[i]=Math.round(value*65535);
  }
  g.setAttribute('normal',new THREE.BufferAttribute(normals,3,true));
  if(inRange)g.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
}
