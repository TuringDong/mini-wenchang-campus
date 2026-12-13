import * as THREE from '../../../../../vendor/three/build/three.module.js';
import source from '../core/scene-data.js';
import { trackPoint } from '../core/layout.js';
import { groundHeight, toLocal } from '../core/plan.js';

const blend = THREE.MathUtils.lerp;
export function buildField({ root, fill }) {
  const poleMaterial=new THREE.MeshStandardMaterial({color:'#e7e5d9',roughness:.5});
  poleMaterial.userData._disposableCampusMat=true;
  const poleGeometry=new THREE.CylinderGeometry(1,1,1,8);
  function pole(a,b,radius) {
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start);
    const mesh=new THREE.Mesh(poleGeometry,poleMaterial);
    mesh.position.copy(start).lerp(end,.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
    mesh.scale.set(radius,delta.length(),radius);
    root.add(mesh);
  }
  function detailPoint([x,z,y]) {
    const [u,v]=toLocal(trackPoint([x,z]));
    return [u,groundHeight(u,v)+y+.07,v];
  }
  for(const detail of source.objects.filter(o=>o.type==='segments')){
    for(const segment of detail.lines){
      const pts=segment.map(detailPoint);
      for(let i=1;i<pts.length;i++)pole(pts[i-1],pts[i],detail.flag ? .043 : .079);
      if(!detail.flag&&pts.length===4){
        const depth=[2.0*Math.sign((pts[0][0]+pts[3][0])*.5-100),0,1.1*Math.sign((pts[0][2]+pts[3][2])*.5+137)];
        const back=(p)=>p.map((v,i)=>v+depth[i]);
        const rearLeft=back(pts[0]),rearRight=back(pts[3]);
        pole(pts[0],rearLeft,.045);pole(pts[3],rearRight,.045);
        pole(rearLeft,rearRight,.045);
        for(let i=0;i<=14;i++){
          const t=i/14;
          pole(pts[1].map((v,j)=>blend(v,pts[2][j],t)),
            rearLeft.map((v,j)=>blend(v,rearRight[j],t)),.012);
        }
      }
    }
    if(detail.flag)fill(detail.flag.map(detailPoint),detail.flagColor);
  }
}
