import * as THREE from '../../../../vendor/three/build/three.module.js';
import source from './scene-data.js';
import {buildMuseumEntrance, museumCamera, museumGroundOffset, museumPoint, toMuseum} from './museum-entrance.js';

const worldAngle = -.46;
const ca = Math.cos(worldAngle), sa = Math.sin(worldAngle);
const clamp = THREE.MathUtils.clamp;
const blend = THREE.MathUtils.lerp;
const tau = Math.PI * 2;
const zShift = -10;
const high = 1.44;
const [museumX,museumZ]=museumPoint(0,7.7);
export const bounds = { minX:-204,maxX:146,minZ:-278,maxZ:87 };
const defaultSpawn = {x:0,z:79,y:0,yaw:Math.PI,camOff:[9,9,18]};
export const route = [
  {id:'gate', name:'建设路正门', x:0,z:79, camera:[.12,.21,15.5], description:'从校名墙和门房之间进入校园。'},
  {id:'stairs', name:'入口台阶', x:0,z:36, camera:[.12,.27,9.4], description:'沿宽台阶上行，紫光楼逐渐出现在前方。'},
  {id:'statue', name:'孔子像', x:4.2,z:-4.4, camera:[.52,.27,6.6], description:'浅色拱手立像立在深色双层圆台上。'},
  {id:'hall', name:'紫光楼', x:0,z:-24.7, camera:[.12,.27,9.4], description:'抬头能看到红顶塔亭、红白立面和蓝色玻璃转角。'},
  {id:'center', name:'紫薇花活动中心', x:100,z:33, camera:[.30,.195,24], description:'入口两侧是三角格栅，门厅上方有金色招牌。'},
  {id:'field', name:'田径场', x:-113,z:-132, camera:[-2.39,.32,19], description:'从跑道和绿茵旁可以看到蓝色看台、球门和旗杆。'},
  {id:'heritage', name:'爨文化博物馆', x:museumX,z:museumZ, camera:museumCamera, description:'南碑瑰宝门楼 · 可穿过门洞'}
];
export const guidePoints = [
  [0,68],[0,52],[0,36],[0,13],[4.2,1],[4.2,-5],[4.2,-12],[0,-24.7]
];
export const tours = {
  entry: {start:'gate', end:'hall', points:guidePoints},
  center: {start:'stairs', end:'center', points:[
    [12,37],[36,37],[60,37],[84,37],[96,35],[100,33]
  ]},
  field: {start:'hall', end:'field', points:[
    [-12,-25],[-20,-23],[-32,-19],[-37,-19],[-39,-26],[-43,-38],
    [-45,-50],[-57,-62],[-81,-86],[-93,-98],[-94,-104],[-103,-116],[-113,-132]
  ]},
  heritage: {start:'field', end:'heritage', points:[
    [-103,-116],[-94,-104],[-82,-104],[-70,-110],[-58,-116],[-46,-123],[-34,-129],[-22,-133],
    [-10,-137],[2,-142],[14,-147],[18,-150],[31,-152],[40,-158],[46,-170],[museumX,museumZ]
  ]}
};
export function toLocal([x,y]) {
  return [-(x-67)*sa+(y-15)*ca,(x-67)*ca+(y-15)*sa+zShift];
}
export const mapOutline=source.data.campus.map(toLocal);
export const mapBuildings=source.data.buildings.map(p=>p.map(toLocal));
export const mapPitches=source.data.pitches.map(p=>p.map(toLocal));
export function groundHeight(x,z) {
  if(z>=47) return 0;
  if(z<=37) return high+museumGroundOffset(x,z);
  return high*(47-z)/10;
}
function inside(ring,x,z) {
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[i],[bx,bz]=ring[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
  }
  return hit;
}
function rectangle(x,z,w,d,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
    .map(([u,v])=>[x+c*u-s*v,z+s*u+c*v]);
}
function circle(x,z,r,n=40) {
  return Array.from({length:n},(_,i)=>[x+r*Math.cos(tau*i/n),z+r*Math.sin(tau*i/n)]);
}
function mixPoint(a,b,t) { return [blend(a[0],b[0],t),blend(a[1],b[1],t)]; }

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

export function buildWenchangWorld() {
  const root=new THREE.Group();
  root.name='文昌校区试玩';
  const batches=new Map();
  const footprints=[];
  let currentElevation=(_x,z)=>z>=47?0:z<=37?high:high*(47-z)/10;
  const terrainElevation=currentElevation;
  const fill=(points,color,detailed=false)=>{
    if(points.length<3)return;
    let batch=batches.get(color);
    if(!batch){batch={vertices:[]};batches.set(color,batch);}
    if(detailed)batch.sculpture=true;
    const data=batch.vertices;
    if(points.length===3 || points.length===4){
      data.push(...points[0],...points[1],...points[2]);
      if(points.length===4)data.push(...points[0],...points[2],...points[3]);
      return;
    }
    const xz=points.map(([x,_y,z])=>new THREE.Vector2(x,z));
    for(const face of THREE.ShapeUtils.triangulateShape(xz,[]))for(const i of face)data.push(...points[i]);
  };
  function floor(poly,color,offset=0,elevation=currentElevation){
    fill(poly.map(([x,z])=>[x,elevation(x,z)+offset,z]),color);
  }
  function tiledRoof(ring,top) {
    const edges=ring.map((a,i)=>[a,ring[(i+1)%ring.length]]);
    const [a,b]=edges.reduce((best, edge)=>{
      const length=([p,q])=>Math.hypot(q[0]-p[0],q[1]-p[1]);
      return length(edge)>length(best)?edge:best;
    });
    const d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
    const coords=ring.map(([x,z])=>[x*ux+z*uz,-x*uz+z*ux]);
    const l=Math.min(...coords.map(p=>p[0]))-.48,r=Math.max(...coords.map(p=>p[0]))+.48;
    const n=Math.min(...coords.map(p=>p[1]))-.46,s=Math.max(...coords.map(p=>p[1]))+.46;
    const mid=(s+n)*.5, rise=clamp((s-n)*.28,.70,2.0);
    const ridgeL=l+(r-l)*.12,ridgeR=r-(r-l)*.12;
    const tv=(u,v,y)=>[u*ux-v*uz,y,u*uz+v*ux];
    for(const edge of [n,s]){
      const rows=6,cols=clamp(Math.ceil((r-l)/.52),8,39);
      const point=(u,v)=>{
        const sideY=rise*v**1.28;
        const curl=(Math.abs(u-.5)*2)**7 * (1-v)**2 * .33;
        const ridgeRipple=(.04*Math.cos(u*cols*tau))*(1-v);
        return tv(blend(blend(l,r,u),blend(ridgeL,ridgeR,u),v),blend(edge,mid,v),top+.16+sideY+curl+ridgeRipple);
      };
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const u=i/cols,u1=(i+1)/cols,v=j/rows,v1=(j+1)/rows;
        fill([point(u,v),point(u1,v),point(u1,v1),point(u,v1)],
          ['#b96b37','#cb8147','#bb703d','#d08b4a'][(i*7+j*3)%4]);
      }
    }
    for(const [a0,a1] of [[l,ridgeL],[r,ridgeR]]){
      fill([tv(a0,n,top+.18),tv(a0,s,top+.18),tv(a1,mid,top+.16+rise)],'#a05b36');
    }
    const ridgeWidth=.11,ry=top+.22+rise;
    fill([tv(ridgeL,mid-ridgeWidth,ry),tv(ridgeR,mid-ridgeWidth,ry),
      tv(ridgeR,mid+ridgeWidth,ry),tv(ridgeL,mid+ridgeWidth,ry)],'#865034');
  }
  const tint=(color,light)=>'#'+new THREE.Color(color).multiplyScalar(light).getHexString();
  function walls(ring,lower,upper,material,model={}){
    if(ring.length<3||upper<=lower)return;
    const midpoint=ring.reduce(([x,z],q)=>[x+q[0]/ring.length,z+q[1]/ring.length],[0,0]);
    const base=currentElevation(...midpoint);
    const bottom=lower+base,top=upper+base;
    const roof=ring.map(([x,z])=>[x,top,z]);
    const winding=Math.sign(ring.reduce((sum,[x,z],i)=>{
      const [a,b]=ring[(i+1)%ring.length];
      return sum+x*b-z*a;
    },0));
    const hasBarrel=model.roofType==='barrel'&&ring.length>4;
    fill(roof,material.roof);
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
      const rise=top-bottom;
      const point=(t,f,e=0)=>{
        const [x,z]=mixPoint(a,b,t);
        const dx=b[0]-a[0],dz=b[1]-a[1];
        return [x+dz*e*winding/length,blend(bottom,top,f),z-dx*e*winding/length];
      };
      const panel=(s,t,u,v,c,e=.016)=>fill([point(s,t,e),point(u,t,e),point(u,v,e),point(s,v,e)],c);
      if(length<.07)continue;
      panel(0,0,1,1,material.wall,0);
      if(length<1.9||rise<2.6)continue;
      if(material.style==='heritage'){
        panel(0,.75,1,.91,'#465f53');
        panel(0,.08,1,.17,'#b9ae96');
        panel(.28,.16,.72,.75,'#733d31');
        panel(.485,.16,.515,.75,'#4a312b',.026);
        panel(.28,.70,.72,.75,'#a1714a',.028);
        for(let k=1;k<12;k++){
          const u=k/12;
          panel(u-.010,.77,u+.010,.89,k%2?'#bf9f65':'#687c60',.021);
        }
        continue;
      }
      const detail=material.style==='school'||material.style==='plain'||material.style==='glass'||material.style==='center';
      if(!detail)continue;
      panel(0,0,1,.10,tint(material.wall,.74));
      panel(0,.94,1,1,material.trim);
      if(model.part==='center'&&i===model.primary){
        panel(.035,.12,.265,.88,'#5b6b71');
        panel(.735,.12,.965,.88,'#5b6b71');
        panel(.29,.04,.71,.95,'#788487');
        panel(.33,.035,.67,.38,'#324449',.023);
        const sign=point(.5,.675,.079);
        const nx=(b[1]-a[1])*winding/length,nz=-(b[0]-a[0])*winding/length;
        const yaw=Math.atan2(nx,nz);
        namePlate('紫薇花',...sign,length*.26,1.42,'#ecd08a',false,yaw);
        const label=point(.5,.533,.078);
        namePlate('活动中心',...label,length*.20,.78,'#f2d9a1',false,yaw);
        for(const x of [.035,.735])for(let a=0;a<5;a++)for(let b=0;b<5;b++){
          const u=x+a*.046,v=.12+b*.152;
          fill([point(u,v,.03),point(u+.008,v,.03),point(u+.046,v+.152,.03),point(u+.038,v+.152,.03)],'#d0d4ca');
          fill([point(u+.046,v,.031),point(u+.038,v,.031),point(u,v+.152,.031),point(u+.008,v+.152,.031)],'#bdc6c1');
        }
        continue;
      }
      const bays=clamp(Math.round(length/3.9),1,19),storeys=Math.round(rise/3.65);
      for(let level=0;level<storeys;level++){
        const low=(level+.24)/storeys, hi=(level+.81)/storeys;
        if(material.style==='school')panel(0,(level+.85)/storeys,1,(level+.96)/storeys,material.trim);
        for(let bay=0;bay<bays;bay++){
          const u=(bay+.11)/bays,v=(bay+.88)/bays;
          if(model.part==='hall'&&i===model.primary&&u>.39&&u<.60)continue;
          panel(u,low,v,hi,material.trim);
          const gap=.045/bays;
          panel(u+gap,low+.021/storeys,v-gap,hi-.023/storeys,
            tint(material.glass,.69+((bay*17+level*29)%13)*.041),.028);
          panel((u+v)/2-gap*.70,low,(u+v)/2+gap*.70,hi,material.trim,.033);
        }
      }
      if(material.style==='school')for(let bay=0;bay<=bays;bay+=2) {
        panel(clamp(bay/bays-.015,0,1),.08,clamp(bay/bays+.016,0,1),.96,material.trim,.035);
      }
      if(model.part==='hall'&&i===model.primary){
        panel(.42,.08,.61,.98,'#e9e1d0',.04);
        panel(.445,.19,.585,.89,'#506b7a',.045);
        panel(.435,.03,.595,.185,'#424e50',.048);
        for(let j=1;j<8;j++)panel(.441+j*.018,.19,.446+j*.018,.89,'#d5d0c6',.05);
        panel(.42,.87,.61,.94,'#eee4d0',.052);
      }
    }
    if(model.roofType==='tile')tiledRoof(ring,top);
    if(hasBarrel){
      const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
      for(let i=0;i<16;i++){
        const s=i/16,t=(i+1)/16;
        const z=blend(minZ,maxZ,s),zz=blend(minZ,maxZ,t);
        const h=top+3.4*Math.sin(Math.PI*s),hh=top+3.4*Math.sin(Math.PI*t);
        fill([[minX,h,z],[maxX,h,z],[maxX,hh,zz],[minX,hh,zz]],i%2?'#a4b5b8':'#a9bdc0');
      }
    }
  }
  const concrete={wall:'#9a9286',roof:'#c6bcac',trim:'#dfd8c8',style:'solid'};
  const granite={wall:'#7b665b',roof:'#bda497',trim:'#c9b7a8',style:'solid'};
  function box(x,z,w,d,base,top,mat,collision=false,angle=0){
    const ring=rectangle(x,z,w,d,angle);
    walls(ring,base,top,mat);
    if(collision)footprints.push(ring);
  }
  function namePlate(text,x,y,z,w,h,color,vertical=false,yaw=0){
    if(typeof document==='undefined')return;
    const c=document.createElement('canvas');
    c.width=vertical?128:512;c.height=vertical?512:128;
    const cx=c.getContext('2d');
    cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=color;
    cx.font=vertical?'700 59px "Microsoft YaHei", sans-serif':'700 67px "Microsoft YaHei", sans-serif';
    if(vertical)[...text].forEach((letter,i)=>cx.fillText(letter,64,42+i*70));
    else cx.fillText(text,256,65);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
    m.userData._disposableCampusMat=true;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);
    mesh.position.set(x,y,z);
    mesh.rotation.y=yaw;
    root.add(mesh);
  }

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
  currentElevation=()=>0;
  for(let i=0;i<steps;i++){
    const z=47-(i+.5)*10/steps;
    box(0,z,22,10/steps+.025,0,high*(i+1)/steps,
      {wall:pavingEdge,roof:i%2?paved:'#d6cbb8',style:'solid'});
  }
  currentElevation=terrainElevation;
  for(const x of [-14.2,14.2]){
    for(const z of [27,14,1,-16]) box(x,z,5.3,7.3,0,.27,{wall:'#ad9b83',roof:'#728e59',style:'solid'});
  }
  // School gate pavilions and the vertical stone sign face the approach.
  const gateRoof={wall:'#66574b',roof:'#817265',style:'solid'};
  box(-14,73,10.7,6.1,0,3.75,concrete,true);
  box(-14,73,11.8,7.0,3.75,4.26,gateRoof);
  box(-13.4,76.08,6,.055,.64,3.0,{wall:'#52696c',roof:'#7d9896',style:'solid'});
  for(const x of [-15.55,-13.4,-11.25])box(x,76.14,.11,.07,.64,3.0,concrete);
  box(14.9,73.0,10.1,6.0,0,3.62,concrete,true);
  box(14.9,73.0,11.1,6.9,3.62,4.16,gateRoof);
  box(9.2,74.4,2.35,2.30,0,9.0,granite,true);
  box(9.2,75.57,1.55,.08,.79,8.82,{wall:'#745249',roof:'#8e6a5a',style:'solid'});
  namePlate('曲靖市第一中学',9.2,4.59,75.64,1.44,7.25,'#ecca71',true);
  namePlate('校园警务室',-13.7,3.29,76.11,5.4,.62,'#eef4e9');
  for(const x of [-8.8,7.1]) {
    for(let i=0;i<7;i++)box(x+i*.19,72.9,.08,.29,0,1.15,{wall:'#4a5654',roof:'#7c8481',style:'solid'});
  }

  for(const object of source.objects){
    if(object.type!=='solid')continue;
    const [ex,ey]=object.ring[0];
    const nearPreviousGate=ex>126&&ex<165&&ey>-44&&ey<0;
    const oldStair=object.height<1.8&&ex>99&&ey<23;
    const oldStatue=Math.abs(ex-67)<2.05&&Math.abs(ey-15)<2.05;
    const [mx,my]=object.ring.reduce(([x,y],p)=>[x+p[0]/object.ring.length,y+p[1]/object.ring.length],[0,0]);
    const oldMuseum=Math.abs(mx+65)<14&&my>94&&my<125&&
      (object.roofType==='tile'||(object.ring.length===12&&object.height===1.2));
    if(nearPreviousGate||oldStair||oldStatue||oldMuseum)continue;
    const ring=object.ring.map(toLocal);
    const stadiumSeat=['#6a9bac','#82b1c2'].includes(object.material.roof);
    const material=stadiumSeat?{...object.material,wall:object.material.roof}:object.material;
    walls(ring,object.base||0,object.height,material,object);
    if(object.occupies)footprints.push(ring);
  }
  buildMuseumEntrance(root,high,footprints);

  const stone={wall:'#333e43',roof:'#516060',style:'solid'};
  const edgeStone={wall:'#47585d',roof:'#606f70',style:'solid'};
  walls(circle(0,statueZ,1.86),0,.34,stone);
  walls(circle(0,statueZ,1.84),.34,.39,edgeStone);
  walls(circle(0,statueZ,1.29),.39,.69,stone);
  walls(circle(0,statueZ,1.27),.69,.735,edgeStone);
  footprints.push(circle(0,statueZ,1.88,18));
  for(const {vertices,color} of source.sculptureFaces){
    fill(vertices.map(([x,z,y])=>[x,y+high,z+statueZ]),color,true);
  }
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
    const [u,v]=toLocal([x,z]);
    return [u,groundHeight(u,v)+y+.07,v];
  }
  for(const detail of source.objects.filter(o=>o.type==='segments')){
    for(const segment of detail.lines){
      const pts=segment.map(detailPoint);
      for(let i=1;i<pts.length;i++)pole(pts[i-1],pts[i],detail.flag ? .043 : .079);
      if(!detail.flag&&pts.length===4){
        const depth=[2.0*Math.sign((pts[0][0]+pts[3][0])*.5+100),0,1.1*Math.sign((pts[0][2]+pts[3][2])*.5+137)];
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
  const foliage=['#617944','#6a854c','#7b9558','#526e46','#8ca466'];
  const treeGeometry=new THREE.IcosahedronGeometry(1,1);
  const treeGroups=foliage.map(()=>[]);
  const trunkGroups=[];
  function addTree(x,z,r,h,seed){
    const y=groundHeight(x,z);
    trunkGroups.push([x,y+h*.31,z,r*.14,h*.66,r*.14]);
    floor(circle(x+.7,z+.53,r*.88,16),'#6e8055',.018);
    for(let i=0;i<7;i++){
      const a=i*tau/6+seed;
      const d=i===6?0:.48*r;
      treeGroups[(i+Math.floor(Math.abs(seed)*17))%foliage.length]
        .push([x+Math.cos(a)*d,y+h*(i===6?.92:.68+Math.sin(i*17)*.08),z+Math.sin(a)*d,
          r*.72,r*.74+(i===6?.42:0),r*.71]);
    }
  }
  for(const object of source.objects){
    if(object.type!=='tree')continue;
    const [x,z]=toLocal([object.x,object.y]);
    const [along,front]=toMuseum(x,z);
    if(Math.abs(along)<15.7&&front>1.65&&front<30)continue;
    if(Math.abs(x)<12.0&&z>-23&&z<80)continue;
    addTree(x,z,object.r,object.h,object.seed);
  }
  for(const side of [-1,1])for(const z of [28,14,-1,-16]){
    addTree(side*(z===14?15.4:14.7),z,2.65,6.1,side+z*.16);
  }
  const dummy=new THREE.Object3D();
  function instances(geometry,color,rows){
    if(!rows.length)return;
    const material=new THREE.MeshStandardMaterial({color,roughness:1});
    material.userData._disposableCampusMat=true;
    const mesh=new THREE.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([x,y,z,sx,sy,sz],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);
      dummy.rotation.y=i*.34;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
    root.add(mesh);
  }
  foliage.forEach((color,i)=>instances(treeGeometry,color,treeGroups[i]));
  instances(new THREE.CylinderGeometry(.61,1,1,7),'#675a46',trunkGroups);

  for(const [color,batch] of batches){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.vertices,3));
    geometry.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({color,roughness:.86,side:THREE.DoubleSide});
    material.userData._disposableCampusMat=true;
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=batch.sculpture?'孔子像·石雕曲面':'文昌校区·材质';
    root.add(mesh);
  }
  const colliders=[];
  for(const ring of footprints){
    const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
    const x0=Math.max(bounds.minX,Math.min(...xs)),x1=Math.min(bounds.maxX,Math.max(...xs));
    const z0=Math.max(bounds.minZ,Math.min(...zs)),z1=Math.min(bounds.maxZ,Math.max(...zs));
    if(x1<=x0||z1<=z0)continue;
    const step=1.8;
    for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step){
      const maxX=Math.min(x+step,x1),maxZ=Math.min(z+step,z1);
      if(inside(ring,(x+maxX)*.5,(z+maxZ)*.5))colliders.push({minX:x,maxX,minZ:z,maxZ});
    }
  }
  function isObstructed(x,z,r=.32){
    return [[0,0],[r,0],[-r,0],[0,r],[0,-r]]
      .some(([dx,dz])=>footprints.some(p=>inside(p,x+dx,z+dz)));
  }
  function isBlocked(x,z,r=.32){
    for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){
      if(!inside(mapOutline,x+dx,z+dz)&&!(Math.abs(x+dx)<24&&z+dz>=58&&z+dz<=bounds.maxZ))return true;
    }
    return isObstructed(x,z,r);
  }
  const teleports=Object.fromEntries(route.map(p=>[p.id,{...p,yaw:Math.PI,camOff:[7,8,16]}]));
  return {root,bounds,defaultSpawn,colliders,teleports,isBlocked,isObstructed,getGroundY:groundHeight,update(){}};
}
