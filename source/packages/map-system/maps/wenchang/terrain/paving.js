import { trackGates } from './fences.js';
import { standSite } from '../core/stand-plan.js';
import * as THREE from '../../../../../vendor/three/build/three.module.js';
import source from '../core/scene-data.js';
import { paths, roads, northWalkway, rixinWalkway, trackPoint, walkwayWidths } from '../core/layout.js';
import { addCourts } from './sports-courts.js';
import { bounds, plazaCenter, plazaRadius, circle, high, mapOutline, rectangle, terrainElevation, toLocal } from '../core/plan.js';

export const turfColor='#899a69';
const blend = THREE.MathUtils.lerp;
function addPavingSurface(root, layers, elevation) {
  if (typeof document === 'undefined') return;
  layers.sort((a,b)=>a.order-b.order);
  // Draw the paving and its markings into one surface. The three grade
  // sections share texture coordinates, and no paving triangles overlap.
  const tiles = [
    [-68,48,-112,85,8],
    [-245,-68,-362,170,5],
    [48,284,-362,170,5],
    [-68,48,-362,-112,5],
    [-68,48,85,170,5],
  ];
  for (const [minX,maxX,minZ,maxZ,pixelsPerMeter] of tiles) {
    const width=maxX-minX, length=maxZ-minZ;
    const canvas=document.createElement('canvas');
    canvas.width=width*pixelsPerMeter;
    canvas.height=length*pixelsPerMeter;
    const ctx=canvas.getContext('2d');
    ctx.setTransform(pixelsPerMeter,0,0,pixelsPerMeter,-minX*pixelsPerMeter,-minZ*pixelsPerMeter);
    for (const {path,color,width:stroke} of layers) {
      ctx.lineJoin='round';
      ctx.lineCap='round';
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
    ctx.globalCompositeOperation='destination-out';
    ctx.beginPath();
    ctx.arc(...plazaCenter,plazaRadius,0,2*Math.PI);
    ctx.fill();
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
  floor(rectangle(0,0,3600,3600),'#a5b096',-.19,()=>0);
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
    if(hi!==37)floor(stripPoly,turfColor,-.10);
    else {
      const outer=stripPoly.map(p=>new THREE.Vector2(...p));
      const hole=circle(...plazaCenter,plazaRadius,128).map(p=>new THREE.Vector2(...p));
      const vertices=[...stripPoly,...hole.map(p=>p.toArray())];
      for(const triangle of THREE.ShapeUtils.triangulateShape(outer,[hole])){
        floor(triangle.map(i=>vertices[i]),turfColor,-.10);
      }
    }
  }
  const pavingLayers = [];
  function lane(pts,width,color,order) {
    pavingLayers.push({path:pts.map(toLocal),width,color,order});
  }
  for(const {pts,width} of roads) {
    lane(pts,width+3,'#bdbdb3',.01);
    lane(pts,width,'#797d7b',.02);
    lane(pts,.32,'#dbdbc9',.03);
  }
  // Paint each band across the whole network before the next inset.
  // Asphalt covers the ends of the stone paths at shared junctions.
  function walkway(path,{pavement,total},stone=false) {
    lane(path,total,'#999989',.033);
    lane(path,total-.18,'#c3c0b2',.034);
    lane(path,pavement+.16,'#83847e',.035);
    lane(path,pavement,stone?'#b5afa1':'#888b89',.036);
    if(!stone){
      lane(path,pavement-.34,'#929593',.039);
      return;
    }
    // Carry joint spacing through bends and leave both tie-ins plain.
    const length=path.slice(1).reduce((sum,[x,y],i)=>
      sum+Math.hypot(x-path[i][0],y-path[i][1]),0);
    let offset=0, joint=3.6;
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1], dx=path[i][0]-x, dy=path[i][1]-y;
      const len=Math.hypot(dx,dy);
      for(;joint<offset+len && joint<length-3.2;joint+=1.8){
        const t=(joint-offset)/len, half=(pavement-.12)/(2*len);
        lane([-half,half].map(k=>[x+t*dx-k*dy,y+t*dy+k*dx]),.065,'#918d84',.037);
      }
      offset+=len;
    }
  }
  for(const path of paths)walkway(path,walkwayWidths(path),path===rixinWalkway || path===northWalkway);
  for(const gate of trackGates)walkway(gate.approach,gate,true);
  // Blue apron meets the track underneath its surveyed outer edge.
  pavingLayers.push({path:[standSite(-14,3.9),standSite(14,3.9),[-58,-5],[-60.3,-33]].map(toLocal),
    color:'#59678b',order:.041});
  // Preserve the surveyed running lanes and football markings.
  // The original export interleaved these with obsolete roads and court pads.
  const track=source.ground.slice(77,86);
  const football=source.ground.slice(86,97);
  for(const item of [...track,...football]){
    const path=item.ring.map(p=>toLocal(trackPoint(p)));
    pavingLayers.push({path, color:item.fill || item.stroke,
      width:item.fill ? undefined : item.width, order:.043+item.z*.18});
  }
  for(const [u,v,r] of [[51,94,8.4],[-34,84,15]]){
    pavingLayers.push({path:circle(...toLocal([u,v]),r),color:'#b5ad98',order:.032});
  }
  lane([[-128,-14],[-128,-5],[-133,-5]],1.64,'#c4b7a5',.05);
  pavingLayers.push({path:[[-124,131],[-105,131],[-105,138],[-124,138]].map(toLocal),color:'#ccbea4',order:.06});
  pavingLayers.push({path:[[87,105],[99,105],[96,130],[87,130]].map(toLocal),
    color:'#b9b7ae',order:.08});
  addCourts(pavingLayers);
  // Paths and the library's forecourt meet the lane between the two buildings.
  pavingLayers.push({path:[[-134,99],[-133,112],[-118,112],[-118,99]].map(toLocal),
    color:'#cec5b0',order:.035});
  const paved='#d1c6b2',pavingEdge='#aea18e',grout='#b9aa96';
  const mark = (x1,z1,x2,z2,width,order,color=grout) =>
    pavingLayers.push({path:[[x1,z1],[x2,z2]], color, width, order});
  pavingLayers.push(
    {path:rectangle(0,65,34,36),color:paved,order:.055},
    {path:rectangle(0,9,23,56),color:paved,order:.084},
    {path:rectangle(0,-22,35,12),color:'#d9cfbd',order:.094},
    {path:rectangle(-100,30,22,13,.30),color:'#bcb4a5',order:.082},
  );
  for(let z=49;z<82;z+=2.2)mark(-16.2,z,16.2,z,.047,.063);
  for(let x=-16;x<=16;x+=2.2)mark(x,48,x,83,.048,.064);
  for(let x=-10;x<=10;x+=2.2)mark(x,-18,x,37,.045,.092);
  for(let z=-17;z<37;z+=2.1)mark(-11.2,z,11.2,z,.045,.093);
  for(let i=0;i<6;i++){
    mark(-89.4-i*.60,32.2+i*1.04,-109.9-i*.60,26.1+i*1.04,.054,.093,'#a69d8e');
  }
  // Crossing and stone approach on the central axis.
  pavingLayers.push({path:rectangle(0,6,23,6),color:'#888884',order:.10});
  for(let i=-3;i<=3;i++)mark(i*1.56,3.65,i*1.56,8.35,.75,.11,'#f3ecd8');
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
