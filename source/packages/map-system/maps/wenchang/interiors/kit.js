import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { materialLibrary } from './materials.js';
import { roomOcclusion } from './occlusion.js';

// Keep UV distances in metres on all six faces. The extra edge rings catch
// highlights on rounded cushions, thin table edges and metal profiles.
function boxGeometry(w,h,d,bevel){
  const radius=Math.min(bevel,w*.45,h*.45,d*.45);
  const segments=radius>.015?5:radius?3:1;
  const geometry=new THREE.BoxGeometry(w,h,d,segments,segments,segments);
  const {position,normal,uv}=geometry.attributes;
  const p=new THREE.Vector3(), n=new THREE.Vector3(), face=new THREE.Vector3();
  const half=new THREE.Vector3(w/2,h/2,d/2);
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    face.fromBufferAttribute(normal,i);
    if(radius){
      n.copy(p).divide(half);
      // Pull each ring onto the rounded corner of the inset box.
      for(const k of ['x','y','z']){
        const sign=Math.sign(n[k]);
        n[k]=sign*Math.round((Math.abs(n[k])*segments-1)/2);
        p[k]=sign*(half[k]-radius);
      }
      n.normalize();
      p.addScaledVector(n,radius);
      position.setXYZ(i,p.x,p.y,p.z);
      normal.setXYZ(i,n.x,n.y,n.z);
    }
    uv.setXY(i,face.x?-p.z*face.x:p.x,face.y?-p.z*face.y:p.y);
  }
  return geometry;
}

function postGeometry(diameter,h){
  const geometry=new THREE.CylinderGeometry(diameter/2,diameter/2,h,40);
  const {uv,normal}=geometry.attributes;
  for(let i=0;i<uv.count;i++){
    const cap=!!normal.getY(i);
    uv.setXY(i,uv.getX(i)*diameter*(cap?1:Math.PI),uv.getY(i)*(cap?diameter:h));
  }
  return geometry;
}

// Soft contact falloff for the small gap between an object and its support.
// One translucent instanced draw per room, independent of shadow resolution.
function contactMaterial(){
  const data=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const dx=(x-31.5)/32,dy=(y-31.5)/32;
    const a=THREE.MathUtils.smoothstep(1-(dx**4+dy**4)**.25,0,.64);
    data.set([255,255,255,Math.round(255*a)],(y*64+x)*4);
  }
  const map=new THREE.DataTexture(data,64,64);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return new THREE.MeshBasicMaterial({map,color:'#160d09',opacity:.56,transparent:true,
    depthWrite:false,toneMapped:false});
}

// Local metres, front wall at negative Z. Static props share geometry and
// material per size, so another row of seats costs no additional draw calls.
export function roomKit(width,depth,{key,direction,sky,groundLight,fill,reflection}){
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#dfedf1');
  const sun=new THREE.DirectionalLight(...key);
  sun.position.set(...direction);
  sun.target.position.y=1.5;
  sun.castShadow=true;
  const extent=Math.hypot(width,depth)*.53;
  const {shadow}=sun;
  Object.assign(shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.1,far:36});
  shadow.camera.updateProjectionMatrix();
  Object.assign(shadow,{bias:-.00013,normalBias:.012,radius:3.2,autoUpdate:false,needsUpdate:true});
  scene.add(sun,sun.target,new THREE.HemisphereLight(sky,groundLight,fill));

  const {surface,bevel}=materialLibrary();
  const batches=new Map(),obstacles=[];
  const pose=new THREE.Object3D();
  const glow=new THREE.MeshBasicMaterial({name:'light',toneMapped:false});
  function part(kind,finish,cast,x,y,z,w,h,d,color,yaw=0,pitch=0){
    const scaled=kind==='contact'||(finish==='light'&&kind==='box');
    const key=[kind,finish,cast,...(scaled?[]:[w,h,d])].join('/');
    if(!batches.has(key)){
      const material=kind==='contact'?contactMaterial():finish==='light'?glow:surface(finish);
      const geometry=kind==='contact'?new THREE.PlaneGeometry():kind==='post'?postGeometry(w,h):
        scaled?new THREE.BoxGeometry():boxGeometry(w,h,d,bevel(finish));
      batches.set(key,{geometry,material,cast,items:[]});
    }
    pose.position.set(x,y,z);
    if(scaled)pose.scale.set(w,h,d);
    else pose.scale.setScalar(1);
    pose.rotation.set(pitch,yaw,0,'YXZ');
    pose.updateMatrix();
    batches.get(key).items.push([pose.matrix.clone(),new THREE.Color(color)]);
  }
  const box=(finish,...args)=>part('box',finish,true,...args);
  // The outer shell receives the indoor key without blocking it at the roof.
  const shell=(finish,...args)=>part('box',finish,false,...args);
  const lamp=(...args)=>shell('light',...args);
  const cylinder=(finish,x,y,z,diameter,h,color)=>part('post',finish,true,x,y,z,diameter,h,diameter,color);
  const contact=(x,y,z,w,d)=>part('contact','contact',false,x,y+.001,z,w,d,1,0xffffff,0,-Math.PI/2);
  function block(x,z,w,d){obstacles.push({x,z,w,d});}
  function blocked(x,z,r=.26){
    return Math.abs(x)+r>=width/2||Math.abs(z)+r>=depth/2||
      obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
  }

  // Screens and distant scenery are self-lit. Pigmented artwork receives the
  // same lighting and shadows as its support.
  function panel(x,y,z,w,h,draw,{yaw=0,pitch=0,repeat=[1,1],size=[512,512],finish='paint',panorama=false}={}){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');
    [canvas.width,canvas.height]=size;
    draw(canvas.getContext('2d'),canvas.width,canvas.height);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(...repeat);
    map.anisotropy=4;
    const material=finish==='light'?glow.clone():surface(finish).clone();
    material.map=map;
    const geometry=panorama?new THREE.CylinderGeometry(w/2,w/2,h,80,1,true):new THREE.PlaneGeometry(w,h);
    if(panorama)material.side=THREE.BackSide;
    const mesh=new THREE.Mesh(geometry,material);
    mesh.receiveShadow=finish!=='light';
    mesh.position.set(x,y,z);
    mesh.rotation.set(pitch,yaw,0,'YXZ');
    scene.add(mesh);
  }
  function lightAt(x,y,z,color,power,distance){
    const bulb=new THREE.PointLight(color,power,distance);
    bulb.position.set(x,y,z);
    scene.add(bulb);
  }
  function finish(views,ground=()=>0){
    for(const {geometry,material,items,cast} of batches.values()){
      const mesh=new THREE.InstancedMesh(geometry,material,items.length);
      items.forEach(([matrix,color],i)=>{
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color);
      });
      mesh.castShadow=cast;
      mesh.receiveShadow=!!material.isMeshStandardMaterial;
      scene.add(mesh);
    }
    batches.clear();
    // Three copies the last caster's map onto the depth material. Keep its
    // uniforms local so later rooms never re-upload a disposed texture.
    const depthMaterial=new THREE.MeshDepthMaterial();
    for(const mesh of scene.children){
      if(mesh.isMesh&&mesh.castShadow)mesh.customDepthMaterial=depthMaterial;
    }
    let probe,volume;
    function prepare(renderer,touch){
      shadow.mapSize.setScalar(touch?1024:2048);
      volume=roomOcclusion(scene,width,depth);
      // Bake the room once for roughness-dependent, view-dependent reflections.
      // Half-float colour targets are optional on mobile WebGL 2.
      if(!renderer.extensions.has('EXT_color_buffer_float'))return;
      const generator=new THREE.PMREMGenerator(renderer);
      const position=new THREE.Vector3(...reflection);
      try{
        probe=generator.fromScene(scene,0,.05,32,{position});
        scene.environment=probe.texture;
        scene.environmentIntensity=.58;
      }finally{
        generator.dispose();
      }
    }
    function dispose(){
      const resources=new Set();
      scene.traverse(mesh=>{
        if(!mesh.isMesh)return;
        if(mesh.isInstancedMesh)mesh.dispose();
        const m=mesh.material;
        resources.add(mesh.geometry).add(m).add(m.map).add(m.bumpMap).add(m.roughnessMap).add(m.emissiveMap);
      });
      for(const item of resources)item?.dispose();
      scene.environment=null;
      depthMaterial.dispose();
      probe?.dispose();
      volume?.dispose();
      shadow.dispose();
    }
    return {scene,views,ground,blocked,obstacles,width,depth,prepare,dispose};
  }
  return {box,shell,lamp,cylinder,block,panel,finish,scene,lightAt,contact,surface};
}
