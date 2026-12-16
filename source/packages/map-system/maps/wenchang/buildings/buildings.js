import * as THREE from '../../../../../vendor/three/build/three.module.js';
import source from '../core/scene-data.js';
import { blocks } from '../core/layout.js';
import { rectangle, tau, terrainElevation, toLocal } from '../core/plan.js';
import { buildHallEntrance } from './hall.js';
import { buildCenterEntrance } from './activity-center.js';

const clamp = THREE.MathUtils.clamp;
const blend = THREE.MathUtils.lerp;
function mixPoint(a,b,t) { return [blend(a[0],b[0],t),blend(a[1],b[1],t)]; }

export function createBuildingTools({ root, fill, footprints }) {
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
  function walls(ring,lower,upper,material,model={},elevation=terrainElevation){
    if(ring.length<3||upper<=lower)return;
    const midpoint=ring.reduce(([x,z],q)=>[x+q[0]/ring.length,z+q[1]/ring.length],[0,0]);
    const base=elevation(...midpoint);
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
      if(length<.0001)continue;
      panel(0,0,1,1,material.wall,0);
      if(length<1.9||rise<2.6)continue;
      if(material.style==='heritage'){
        panel(0,.75,1,.91,'#465f53');
        if(model.id==='courtyard'){
          for(const start of [.045,.755]){
            panel(start,.26,start+.2,.69,'#432e29',.034);
            for(let j=1;j<6;j++){
              const x=start+j/30;
              panel(x-.003,.26,x+.003,.69,'#b9643c',.048);
            }
            for(const y of [.38,.51,.63])panel(start,y,start+.2,y+.016,'#bc7147',.05);
          }
        }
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
      if(model.id==='shops' && length>60){
        for(let k=0;k<10;k++){
          const start=k/10;
          panel(start+.006,.02,start+.094,.74,'#40585d',.04);
          panel(start+.043,.02,start+.046,.74,'#bcccc8',.06);
          panel(start+.002,.76,start+.098,.95,['#426d6a','#9f503d','#516b84'][k%3],.05);
        }
        continue;
      }
      if(model.id==='library' && i===4){
        const sign=point(.5,.22,.095);
        const yaw=Math.atan2((b[1]-a[1])*winding,-(b[0]-a[0])*winding);
        panel(.37,.15,.63,.29,'#824537',.059);
        namePlate('图书馆',...sign,11,3.85,'#fff3db',false,yaw);
      }
      const detail=material.style==='school'||material.style==='plain'||material.style==='glass'||material.style==='center';
      if(!detail)continue;
      panel(0,0,1,.10,tint(material.wall,.74),.009);
      panel(0,.94,1,1,material.trim);
      if(model.part==='center'&&i===model.primary){
        const nx=(b[1]-a[1])*winding/length,nz=-(b[0]-a[0])*winding/length;
        const yaw=Math.atan2(nx,nz);
        buildCenterEntrance({ panel, point, fill, namePlate, length, yaw });
        continue;
      }
      const bays=clamp(Math.round(length/3.9),1,19),storeys=model.id==='center'?2:Math.round(rise/3.65);
      for(let level=0;level<storeys;level++){
        const low=(level+.24)/storeys, hi=(level+.81)/storeys;
        if(material.style==='school')panel(0,(level+.85)/storeys,1,(level+.96)/storeys,material.trim,.022);
        for(let bay=0;bay<bays;bay++){
          const u=(bay+.11)/bays,v=(bay+.88)/bays;
          if(model.part==='hall'&&i===model.primary&&u>.39&&u<.60)continue;
          panel(u,low,v,hi,material.trim);
          const gap=.045/bays;
          panel(u+gap,low+.021/storeys,v-gap,hi-.023/storeys,
            tint(material.glass,.69+((bay*17+level*29)%13)*.041),.032);
          panel((u+v)/2-gap*.70,low,(u+v)/2+gap*.70,hi,material.trim,.048);
        }
      }
      if(material.style==='school')for(let bay=0;bay<=bays;bay+=2) {
        panel(clamp(bay/bays-.015,0,1),.08,clamp(bay/bays+.016,0,1),.96,material.trim,.058);
      }
      if(model.part==='hall'&&i===model.primary){
        buildHallEntrance(panel);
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
  return { walls, box, namePlate };
}

export function buildBuildings({ walls, footprints }) {
  const oldStand=new Set(source.objects.slice(48,56)); // seven bleacher strips and roof
  const replacements = new Map(blocks.filter(b=>b.original).map(block => [block.original, block]));
  for(const original of [...source.objects,...blocks.filter(b=>!b.original)]){
    if(oldStand.has(original))continue;
    if(original===source.objects[16])continue; // replaced by the elevated corridor
    const object = replacements.get(original) ?? original;
    if(object.id==='residence'||object.id==='far-wing'||object.id==='track-wing'||object.type!=='solid')continue;
    const [ex,ey]=object.ring[0];
    const nearPreviousGate=ex>126&&ex<165&&ey>-44&&ey<0;
    const oldStair=object.height<1.8&&ex>99&&ey<23;
    const oldStatue=Math.abs(ex-67)<2.05&&Math.abs(ey-15)<2.05;
    const [mx,my]=object.ring.reduce(([x,y],p)=>[x+p[0]/object.ring.length,y+p[1]/object.ring.length],[0,0]);
    const oldMuseum=Math.abs(mx+65)<14&&my>84&&my<101.2&&
      (object.roofType==='tile'||(object.ring.length===12&&object.height===1.2));
    if(nearPreviousGate||oldStair||oldStatue||oldMuseum)continue;
    const ring=object.ring.map(toLocal);
    if(object.id==='blue-hall'){
      // Curtain wall projects 0.5 m beyond the surveyed east wall.
      footprints.push([[15.5,-58.5],[16.56,-58.5],[17.55,-35],[16.5,-35]].map(toLocal));
    }else walls(ring,object.base||0,object.height,object.material,object);
    if(object.occupies)footprints.push(ring);
  }
}
