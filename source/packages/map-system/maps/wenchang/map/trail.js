import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { distance } from './routing.js';

// One instanced ribbon of chevrons, following the same waypoint list as
// the radar. Keep this outside world.root so the atlas never bakes the HUD.
export function createTrail(scene,world){
  const geometry=new THREE.BufferGeometry();
  const vertices=[],colors=[];
  function arrow(w,h,y,hex){
    const color=new THREE.Color(hex);
    for(const side of [-1,1]){
      for(const [x,z] of [[0,.6],[1,-.15],[1,-.6],[0,.6],[1,-.6],[0,.14]]){
        vertices.push(x*w*side,y,z*h);
        colors.push(color.r,color.g,color.b);
      }
    }
  }
  arrow(.52,1,0,0xffffff);arrow(.45,.84,.008,0x167be4);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false});
  const mesh=new THREE.InstancedMesh(geometry,material,48);
  mesh.frustumCulled=false;mesh.visible=false;
  mesh.name='文昌·步行导航';scene.add(mesh);
  const pose=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3();
  function update(path){
    mesh.visible=!!path;
    if(!path)return;
    mesh.count=0;
    // Measure backwards from the destination to keep marks stationary as
    // the player walks. Sample height on both sides of steps and slopes.
    const y=world.getGroundY;
    let cursor=1.2;
    for(let i=path.length-1;i>0;i--){
      const b=path[i],a=path[i-1],len=distance(a,b);
      if(!len)continue;
      const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
      for(;cursor<len;cursor+=3.5){
        const x=b.x-cursor*dx,z=b.z-cursor*dz;
        if(Math.hypot(x-path[0].x,z-path[0].z)>80)continue;
        const rise=y(x+.45,z)-y(x-.45,z),run=y(x,z+.45)-y(x,z-.45);
        normal.set(-rise,.9,-run).normalize();
        pose.position.set(x,y(x,z)+.19,z);
        pose.quaternion.setFromUnitVectors(up,normal);
        pose.rotateY(Math.atan2(dx,dz));
        pose.updateMatrix();mesh.setMatrixAt(mesh.count++,pose.matrix);
        if(mesh.count===48)break;
      }
      if(mesh.count===48)break;
      cursor-=len;
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update};
}
