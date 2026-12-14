import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { mapOutline } from '../core/plan.js';

export function createCameraUpdater({ camera, movementCamera, scene, world, player, avatarShadow }) {
  const cameraTarget=new THREE.Vector3();
  const desiredCamera=new THREE.Vector3();
  const target=new THREE.Vector3();
  const origin=new THREE.Vector3();
  const ray=new THREE.Vector3();

  return function updateCamera(dt, view){
    const { yaw, elevation, distance, aerial, southAerial, aerialFocus, aerialHeading, aerialScale, reset }=view;
    const p=player.position;
    const pitch=aerial?(southAerial?.53:.81):elevation;
    let orbitDistance=distance;
    if(aerial){
      // Include perspective depth so the courts nearest the gate also fit on phones.
      const tangent=Math.tan(camera.fov*Math.PI/360);
      const extent=mapOutline.map(([x,z])=>{
        const dx=x-aerialFocus[0], dz=z-aerialFocus[1];
        const side=dx*Math.cos(aerialHeading)-dz*Math.sin(aerialHeading);
        const depth=dx*Math.sin(aerialHeading)+dz*Math.cos(aerialHeading);
        const halfHeight=Math.max(Math.abs(side)/camera.aspect,Math.abs(depth*Math.sin(pitch)));
        return depth*Math.cos(pitch)+(halfHeight+(depth<0?25:12))/tangent;
      });
      orbitDistance=Math.max(...extent)*aerialScale;
    }
    const horizontal=orbitDistance*Math.cos(pitch);
    const heading=aerial?aerialHeading:yaw;
    if(aerial)target.set(aerialFocus[0],0,aerialFocus[1]);
    else target.set(p.x,p.y+1.65,p.z-.9);
    desiredCamera.set(target.x+Math.sin(heading)*horizontal,target.y+Math.sin(pitch)*orbitDistance,
      target.z+Math.cos(heading)*horizontal);
    scene.fog.density=aerial?.00088:.0035;
    // Pull the camera forward if the requested position crosses a building.
    if(!aerial){
      origin.copy(target);
      ray.copy(desiredCamera).sub(origin);
      for(let i=2;i<=18;i++){
        const t=i/18;
        const x=origin.x+ray.x*t,z=origin.z+ray.z*t;
        if(world.isObstructed(x,z,.18)){
          desiredCamera.copy(origin).addScaledVector(ray,Math.max(.14,(i-2)/18));
          break;
        }
      }
    }
    // Descend vertically over the destination, using the already clipped
    // camera position to avoid sweeping through a neighbouring building.
    if(view.landing>0){
      const t=view.landing*view.landing;
      desiredCamera.y+=t*105;
      desiredCamera.x+=(target.x-desiredCamera.x)*t*.85;
      desiredCamera.z+=(target.z-desiredCamera.z)*t*.85;
    }
    const smoothing=!reset?1-Math.exp(-dt*13):1;
    camera.position.lerp(desiredCamera,smoothing);
    cameraTarget.lerp(target,smoothing);
    camera.lookAt(cameraTarget);
    movementCamera.position.set(Math.sin(yaw)*8,2,Math.cos(yaw)*8);
    movementCamera.lookAt(0,1,0);
    movementCamera.updateMatrixWorld();
    avatarShadow.position.set(p.x,world.getGroundY(p.x,p.z)+.123,p.z);
  };
}
