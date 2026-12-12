import * as THREE from '../../../../vendor/three/build/three.module.js';
import source from './scene-data.js';
import { bounds, circle, high, mapOutline, rectangle, tau, terrainElevation, toLocal, zShift } from './plan.js';

const blend = THREE.MathUtils.lerp;
function addPavingSurface(root, layers, elevation) {
  if (typeof document === 'undefined') return;
  layers.sort((a,b)=>a.order-b.order);
  // Draw the paving and its markings into one surface. The three grade
  // sections share texture coordinates, and no paving triangles overlap.
  const tiles = [
    [-68,48,-112,85,8],
    [-284,-68,-362,134,3],
    [48,250,-362,134,3],
    [-68,48,-362,-112,3],
    [-68,48,85,134,3],
  ];
  for (const [minX,maxX,minZ,maxZ,pixelsPerMeter] of tiles) {
    const width=maxX-minX, length=maxZ-minZ;
    const canvas=document.createElement('canvas');
    canvas.width=width*pixelsPerMeter;
    canvas.height=length*pixelsPerMeter;
    const ctx=canvas.getContext('2d');
    ctx.setTransform(pixelsPerMeter,0,0,pixelsPerMeter,-minX*pixelsPerMeter,-minZ*pixelsPerMeter);
    for (const {path,color,width:stroke} of layers) {
      ctx.beginPath();
      ctx.moveTo(...path[0]);
      for (const [x,z] of path.slice(1)) ctx.lineTo(x,z);
      if (stroke) {
        ctx.strokeStyle=color;
        ctx.lineWidth=stroke;
        ctx.stroke();
      } else {
        ctx.fillStyle=color;
        ctx.fill();
      }
    }
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.anisotropy=4;
    map.flipY=false;
    const material=new THREE.MeshStandardMaterial({map,alphaTest:.45,roughness:.86});
    material.userData._disposableCampusMat=true;
    const rows=[minZ,...[37,47].filter(z=>z>minZ&&z<maxZ),maxZ];
    const positions=[], uvs=[], indices=[];
    for (const [i,z] of rows.entries()) {
      const v=(z-minZ)/length;
      positions.push(minX,elevation(minX,z)+.055,z,maxX,elevation(maxX,z)+.055,z);
      uvs.push(0,v,1,v);
      if (i>0) {
        const start=(i-1)*2;
        indices.push(start,start+2,start+1,start+1,start+2,start+3);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name='文昌校区·地面铺装';
    root.add(mesh);
  }
}

export function buildPaving({ root, floor, box, walls }) {
  floor(rectangle(0,15,560,560),'#859477',-.19,()=>0);
  // Clip the projected campus outline at the breaks in grade.
  function clipAt(poly,z,above) {
    const clipped=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      const keep=p=>above?p[1]>=z:p[1]<=z;
      if(keep(a))clipped.push(a);
      if(keep(a)!==keep(b))clipped.push([blend(a[0],b[0],(z-a[1])/(b[1]-a[1])),z]);
    }
    return clipped;
  }
  const terraces=[[bounds.minZ,37],[37,47],[47,bounds.maxZ]];
  for(const [lo,hi] of terraces){
    const stripPoly=clipAt(clipAt(mapOutline,lo,true),hi,false);
    floor(stripPoly,'#899a69',-.10);
  }
  const pavingLayers = [];
  for(const item of source.ground) {
    const path=item.ring.map(toLocal);
    if(item.fill&&!['#849661','#ccc4b4','#bfb9a2'].includes(item.fill)){
      pavingLayers.push({path, color:item.fill, order:.015+item.z*.12});
    }
    if(!item.fill&&item.stroke)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      if(Math.max(a[0],b[0])>-12&&Math.min(a[0],b[0])<12&&Math.max(a[1],b[1])>36&&Math.min(a[1],b[1])<49)continue;
      pavingLayers.push({path:[a,b], color:item.stroke, width:Math.max(.055,item.width),
        order:.031+item.z*.12-item.width*.0001});
    }
  }
  const paved='#d1c6b2',pavingEdge='#aea18e',grout='#b9aa96';
  const mark = (x1,z1,x2,z2,width,order,color=grout) =>
    pavingLayers.push({path:[[x1,z1],[x2,z2]], color, width, order});
  pavingLayers.push(
    {path:rectangle(0,65,34,36),color:paved,order:.055},
    {path:rectangle(0,9,23,56),color:paved,order:.084},
    {path:rectangle(0,-22,35,12),color:'#d9cfbd',order:.094},
    {path:rectangle(100,30,22,13,-.30),color:'#bcb4a5',order:.082},
  );
  for(let z=49;z<82;z+=2.2)mark(-16.2,z,16.2,z,.047,.063);
  for(let x=-16;x<=16;x+=2.2)mark(x,48,x,83,.048,.064);
  for(let x=-10;x<=10;x+=2.2)mark(x,-18,x,37,.045,.092);
  for(let z=-17;z<37;z+=2.1)mark(-11.2,z,11.2,z,.045,.093);
  for(let i=0;i<6;i++){
    mark(89.4+i*.60,32.2+i*1.04,109.9+i*.60,26.1+i*1.04,.054,.093,'#a69d8e');
  }
  const statueZ=zShift;
  pavingLayers.push({path:circle(0,statueZ,3.65),color:'#b4a38d',order:.115});
  for(let i=0;i<8;i++){
    const angle=i*tau/8;
    const path=[[1.9,0],[3.48,0],[2.14,.078]]
      .map(([r,a])=>[r*Math.sin(angle+a),statueZ+r*Math.cos(angle+a)]);
    pavingLayers.push({path,color:'#6c675d',order:.13});
  }
  addPavingSurface(root, pavingLayers, terrainElevation);
  const steps=12;
  for(let i=0;i<steps;i++){
    const z=47-(i+.5)*10/steps;
    walls(rectangle(0,z,22,10/steps+.025),0,high*(i+1)/steps,
      {wall:pavingEdge,roof:i%2?paved:'#d6cbb8',style:'solid'}, {}, ()=>0);
  }
  for(const x of [-14.2,14.2]){
    for(const z of [27,14,1,-16]) box(x,z,5.3,7.3,0,.27,{wall:'#ad9b83',roof:'#728e59',style:'solid'});
  }
}
