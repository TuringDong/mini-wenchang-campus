import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { aerialCenter, mapOutline, mapBuildings } from '../core/plan.js';
import { overview, projection } from './projection.js';

// Bake once per world load from the same meshes, textures and materials.
// The original camera, render size, scene fog and indoor lighting survive
// map captures. Do not allocate a second WebGL context or copy the world.
export function createSurvey({renderer,scene,player,avatarShadow,touchMode,trail}){
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,1,2400);
  const scratch=document.createElement('canvas');
  let lastTilt;
  const detail=document.createElement('canvas');
  const snapshot=document.createElement('canvas');
  const {width,height}=overview(),span=Math.ceil(Math.max(width,height)+100);
  const plan=projection({x:aerialCenter[0],z:aerialCenter[1],w:span,h:span,scale:1});
  const oldSize=new THREE.Vector2();
  function capture(view,target,ratio){
    const {x,z,w,h,pitch,heading,scale}=view;
    const s=Math.sin(heading),c=Math.cos(heading),k=Math.sin(pitch),l=Math.cos(pitch);
    const a=w/(2*scale),b=h/(2*scale);
    Object.assign(camera,{left:-a,right:a,top:b,bottom:-b});
    camera.position.set(x+1000*s*l,1000*k,z+1000*c*l);
    camera.up.set(-s*k,l,-c*k);
    camera.lookAt(x,0,z);
    camera.updateProjectionMatrix();
    const prev=renderer.getPixelRatio(),fog=scene.fog,visible=player.root.visible;
    const shadow=avatarShadow.visible,marks=trail.visible;
    renderer.getSize(oldSize);
    try{
      renderer.setDrawingBufferSize(w,h,ratio);
      scene.fog=null;player.root.visible=avatarShadow.visible=trail.visible=false;
      renderer.render(scene,camera);
      target.width=renderer.domElement.width;target.height=renderer.domElement.height;
      target.getContext('2d').drawImage(renderer.domElement,0,0);
    }finally{
      scene.fog=fog;player.root.visible=visible;avatarShadow.visible=shadow;trail.visible=marks;
      renderer.setDrawingBufferSize(oldSize.x,oldSize.y,prev);
    }
    return target;
  }

  function bake(){
    const resolution=touchMode()?1536:2304;
    capture(plan,snapshot,resolution/span);
    const ctx=snapshot.getContext('2d');
    const ratio=snapshot.width/span;
    ctx.scale(ratio,ratio);
    ctx.fillStyle='rgba(250,246,218,.12)';ctx.fillRect(0,0,span,span);
    for(const ring of mapBuildings){
      polygon(ctx,plan,ring);
      ctx.strokeStyle='rgba(52,66,55,.56)';ctx.lineWidth=.53;ctx.stroke();
      ctx.save();ctx.clip();
      ctx.lineWidth=1.45;ctx.strokeStyle='rgba(255,248,222,.84)';ctx.stroke();
      ctx.restore();
    }
  }
  function flat(ctx,view){
    const [x,y]=view.point(plan.x,plan.z),side=span*view.scale;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(view.heading-plan.heading);
    ctx.drawImage(snapshot,-side/2,-side/2,side,side);
    ctx.restore();
  }
  function paint(ctx,view,tilted){
    const {w,h}=view;
    ctx.fillStyle='#e1e9df';ctx.fillRect(0,0,w,h);
    const spacing=32;
    ctx.beginPath();
    for(let x=0;x<w;x+=spacing){ctx.moveTo(x,0);ctx.lineTo(x,h);}
    for(let y=0;y<h;y+=spacing){ctx.moveTo(0,y);ctx.lineTo(w,y);}
    ctx.strokeStyle='#496e5914';ctx.lineWidth=1;ctx.stroke();
    const edge=new Path2D();
    mapOutline.forEach(([x,z],i)=>{
      const p=view.point(x,z);
      if(i)edge.lineTo(...p);else edge.moveTo(...p);
    });
    edge.closePath();
    ctx.save();
    ctx.lineJoin='round';ctx.lineWidth=18;ctx.strokeStyle='#fcfff6';
    ctx.shadowColor='#153f394d';ctx.shadowBlur=26;ctx.shadowOffsetY=10;
    ctx.stroke(edge);ctx.fill(edge);ctx.restore();
    // Leave room for rooftops projecting past the parcel at oblique angles.
    ctx.save();
    if(tilted){
      const bleed=Math.ceil(view.scale*23*Math.cos(view.pitch));
      const mask=new Path2D(edge);
      for(let y=2;y<=bleed;y+=2)mask.addPath(edge,new DOMMatrix().translate(0,-y));
      ctx.clip(mask);
      // Reuse the full oblique projection while panning and zooming.
      // Above the texture's native resolution render a closer crop.
      const span3D=600;
      if(view.scale>5){
        capture(view,detail,Math.min(devicePixelRatio||1,1.5,2048/Math.max(w,h)));
        ctx.drawImage(detail,0,0,w,h);
      }else{
        if(!lastTilt||lastTilt.heading!==view.heading){
          lastTilt=projection({...view,x:plan.x,z:plan.z,w:span3D,h:span3D,scale:1});
          capture(lastTilt,scratch,(touchMode()?1536:2240)/span3D);
        }
        const [u,v]=view.point(lastTilt.x,lastTilt.z);
        const length=view.scale*span3D;
        ctx.drawImage(scratch,u-length/2,v-length/2,length,length);
      }
    }else{
      ctx.clip(edge);flat(ctx,view);
    }
    ctx.restore();
    if(!tilted){
      ctx.strokeStyle='#3e665b';ctx.lineWidth=1.4;ctx.stroke(edge);
    }
  }
  return {bake,paint,flat,capture};
}

export function polygon(ctx,view,ring,y=0){
  ctx.beginPath();
  ring.forEach(([x,z],i)=>{
    const px=view.point(x,z,y);
    if(i)ctx.lineTo(...px);else ctx.moveTo(...px);
  });
  ctx.closePath();
}
