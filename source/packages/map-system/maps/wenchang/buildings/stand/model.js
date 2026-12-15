import * as THREE from '../../../../../../vendor/three/build/three.module.js';
import { createTiledBuilding } from '../tiled-building.js';
import { standOrigin, standSite } from '../../core/stand-plan.js';
import batches from './mesh.js';

export function createStand(){
  const building=createTiledBuilding('主席台',batches,standOrigin,standSite(1,0),(x,y,z)=>{
    if(z< -4 && z> -4.5 && y<7.55)return .72;
    return y>2.89&&y<7.45&&Math.abs(x)<11.5 ? .79+.05*z : 1;
  });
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
