import * as THREE from '../../../../../vendor/three/build/three.module.js';

// Only the metal batches are candidates. Keep long rails, broad uprights,
// glazing and masonry in every view. Ranges refer to triangle corners.
export function addRailDetail(mesh,ranges) {
  // Avoid allocating an index buffer for small batches of trim.
  if(ranges.reduce((n,[start,end])=>n+end-start,0)<3000)return;
  const g=mesh.geometry, p=g.attributes.position;
  const count=g.index?.count ?? p.count;
  const order=g.index?.array ?? new Uint32Array(count);
  if(!g.index)for(let i=0;i<count;i++)order[i]=i;
  const medium=[], fine=[];
  let write=0, cursor=0;
  for(const [start,end] of ranges){
    order.copyWithin(write,cursor,start);
    write+=start-cursor;
    for(let i=start;i<end;i+=3){
      const a=order[i], b=order[i+1], c=order[i+2];
      const x0=p.getX(a), x1=p.getX(b), x2=p.getX(c);
      const z0=p.getZ(a), z1=p.getZ(b), z2=p.getZ(c);
      const width=Math.max(Math.max(x0,x1,x2)-Math.min(x0,x1,x2),
                           Math.max(z0,z1,z2)-Math.min(z0,z1,z2));
      if(width<=.026)fine.push(a,b,c);
      else if(width<=.051)medium.push(a,b,c);
      else {order[write++]=a;order[write++]=b;order[write++]=c;}
    }
    cursor=end;
  }
  if(!g.index && medium.length+fine.length<3000)return;
  order.copyWithin(write,cursor);
  const far=count-fine.length-medium.length, mid=count-fine.length;
  order.set(medium,far);
  order.set(fine,mid);
  if(!g.index)g.setIndex(new THREE.BufferAttribute(order,1));
  g.computeBoundingBox();
  const eye=new THREE.Vector3(), size=new THREE.Vector2();
  // One index buffer and one draw. Use the nearest point on the building
  // instead of its centre so long wings keep their details at street level.
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const height=renderer.getDrawingBufferSize(size).y;
    let scale=height*Math.abs(camera.projectionMatrix.elements[5])*.5;
    if(camera.isPerspectiveCamera){
      eye.setFromMatrixPosition(camera.matrixWorld);
      mesh.worldToLocal(eye);
      scale/=Math.max(.01,g.boundingBox.distanceToPoint(eye));
    }
    // Hysteresis prevents repeated switching during small camera movements.
    const previous=g.drawRange.count;
    if(scale*.051 < (previous===far ? .62 : .48))g.setDrawRange(0,far);
    else if(scale*.026 < (previous<=mid ? .62 : .48))g.setDrawRange(0,mid);
    else g.setDrawRange(0,count);
  };
}
