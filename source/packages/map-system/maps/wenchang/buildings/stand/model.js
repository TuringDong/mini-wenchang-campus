import * as THREE from '../../../../../../vendor/three/build/three.module.js';
import { high, toLocal } from '../../core/plan.js';
import { standOrigin, standSite } from '../../core/stand-plan.js';
import batches from './mesh.js';

function decode(data,signed){
  const raw=atob(data);
  const values=signed ? new Int16Array(raw.length/2) : new Uint16Array(raw.length/2);
  for(let i=0;i<values.length;i++)values[i]=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
  return values;
}

// Square ceramic tiles on the piers and spandrels.
function tileMap(){
  const data=new Uint8Array(64*64*4).fill(255);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=(64*y+x)*4;
    if(y<3||x<3)data.fill(192,i,i+3);
  }
  const map=new THREE.DataTexture(data,64,64);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function createStand(){
  const building=new THREE.Group();
  building.name='主席台';
  const [x,z]=toLocal(standOrigin);
  const [rightX,rightZ]=toLocal(standSite(1,0));
  building.position.set(x,high,z);
  building.rotation.y=Math.atan2(z-rightZ,rightX-x);

  // Split triangle corners to retain the sharp reveals of window frames and ledges.
  for(const glass of [false,true]){
    const points=[],colors=[],uvs=[];
    for(const [name,rgb,xyz,faces] of batches){
      if(['glass','light','shade'].includes(name)!==glass)continue;
      const coords=decode(xyz,true);
      const tile=name==='brick'||name==='tile';
      const ids=decode(faces,false);
      let alongX=true;
      for(let k=0;k<ids.length;k++){
        const index=ids[k];
        if(tile&&k%3===0){
          const xs=[],zs=[];
          for(let j=k;j<k+3;j++){
            xs.push(coords[ids[j]*3]);
            zs.push(coords[ids[j]*3+2]);
          }
          alongX=Math.max(...xs)-Math.min(...xs)>=Math.max(...zs)-Math.min(...zs);
        }
        const i=index*3;
        const x=coords[i]/1000,y=coords[i+1]/1000,z=coords[i+2]/1000;
        points.push(x,y,z);
        if(tile)uvs.push((alongX?x:z)/.1,y/.1);
        else if(!glass)uvs.push(.25,.25);
        const shade=y>2.89&&y<7.45&&Math.abs(x)<11.5 ? .79+.05*z : 1;
        colors.push(rgb[0]*shade,rgb[1]*shade,rgb[2]*shade);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    if(!glass)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.computeVertexNormals();
    const material=new THREE.MeshLambertMaterial({map:glass?null:tileMap(),vertexColors:true,side:THREE.DoubleSide});
    material.userData._disposableCampusMat=true;
    if(glass)material.userData._isWindowGlass=true;
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=glass?'主席台·窗玻璃':'主席台·看台与挑檐';
    building.add(mesh);
  }
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas');
    canvas.width=2048;
    canvas.height=164;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#28242a';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.font='bold 94px "Microsoft YaHei", sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle='#ff5059';
    ctx.shadowColor='#ef242b';
    ctx.shadowBlur=7;
    ctx.fillText('不必纠结结果，做好眼下每一步就是答案。',1024,85,1940);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(15.04,1.2),
      new THREE.MeshBasicMaterial({map,toneMapped:false}));
    screen.name='主席台·电子屏';
    screen.material.userData._disposableCampusMat=true;
    screen.position.set(0,8.57,4.345);
    building.add(screen);
  }
  return building;
}
