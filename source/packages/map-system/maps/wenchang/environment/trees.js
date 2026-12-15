import { artSite } from '../core/art-plan.js';
import source from '../core/scene-data.js';
import { museumPoint, toMuseum } from '../core/museum-plan.js';
import { groundHeight, high, rectangle, toLocal, mapOutline, mapPaths, mapPitches } from '../core/plan.js';
import { inside } from '../core/collision.js';
import { route, tours } from '../gameplay/routes.js';
import { createTreeBatch } from './tree-model.js';

function nearLine(points, x, z, clearance) {
  for (let i=1; i<points.length; i++) {
    const [a,b]=points[i-1], dx=points[i][0]-a, dz=points[i][1]-b;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)));
    if (Math.hypot(x-a-t*dx,z-b-t*dz)<clearance) return true;
  }
  return false;
}

function plantGardens({ shrub }, plant) {
  // Ziguang Hall: narrow whitewashed trees, broader crowns behind them
  // and clipped, occasionally russet shrubs in the eight existing raised beds.
  for (const side of [-1,1]) {
    const beds = side<0 ? [
      [27,27,3.3,7.4,'broad'],[14,13,2.5,9.4,'tall'],[1,1.7,3.1,7.1,'dark'],[-16,-16.8,2.6,8.6,'tall']
    ] : [
      [27,24.7,2.3,8.9,'tall'],[14,14.2,3.6,8.1,'broad'],[1,.3,2.4,10.3,'tall'],[-16,-15,3.2,7.2,'dark']
    ];
    for (const [z,stem,r,h,kind] of beds) {
      const perch=side<0 ? z===14 : z===27;
      plant(side*14.65,stem,r,h,kind,true,high+.27,perch);
      // Leave the inside edge of the two cat beds open.
      const inset=(side<0 ? z===27 : z===1) ? .94 : 0;
      const accent = z===14 || z===-16 ? 'copper':'lime';
      const end = stem<z ? 1 : -1;
      shrub(side*(13.07+inset),high+.27,z-1.9,1.35,1.77,'dark');
      shrub(side*(12.6+inset),high+.27,z+.24,.94,1.04,accent);
      shrub(side*(13.24+inset),high+.27,z+2.07,1.41,1.8,'broad');
      shrub(side*15.29,high+.27,z+end*2.01,1.35,1.65,'dark');
      shrub(side*14.28,high+.27,z+end*.61,.91,1.31,accent);
      shrub(side*15.77,high+.27,z-end*1.56,.86,1.06,'lime');
    }
  }
  for (const [x,z,r,h,kind] of [
    [-21,-13,3.8,14.5,'tall'],[-25.8,-7.5,3.3,12.6,'tall'],[-20,-4,3.4,7.2,'dark'],
    [-22.5,6,4.1,9,'broad'],[-19,25,3.8,7.6,'broad'],[-22.7,33,4.5,9,'broad'],
    [21,-12,3.4,8.4,'tall'],[23.2,-3.5,3.8,9.3,'broad'],[20.6,7,3.4,8.2,'dark'],
    [24.7,16,4.3,9.1,'broad'],[18.9,19.5,2.8,6.9,'dark'],
    [-17.4,53,4.3,9.6,'broad'],[-21,67.5,3.4,8.9,'dark'],
    [18.8,64.4,4.2,11.2,'broad'],[21.4,55.7,3.6,8.2,'dark']
  ]) plant(x,z,r,h,kind,true);

  // Smaller, low-forking specimens make an uneven middle storey. Keep the
  // lower foliage behind the path edge and leave breaks at the crossings.
  for (const [x,z,r,h,kind] of [
    [-18.5,-19,2.6,5.8,'dark'],[-17.5,-9,2.05,4.1,'lime'],[-25.8,-1,3.3,6.5,'dark'],
    [-17.8,7.6,2.6,5.6,'dark'],[-24.3,10,2.15,4.7,'broad'],
    [20.6,-17.3,2.5,4.8,'dark'],[17.4,-7.7,2.4,5.4,'broad'],[23.2,2.4,2.5,5.9,'dark'],
    [17.7,10.8,2.26,4.2,'lime'],[25.3,9.8,3.1,6.3,'dark'],[19,50.1,2.6,5.6,'dark']
  ]) plant(x,z,r,h,kind);
  for (const [x,z,r,h,kind] of [
    [-19,-17,1.87,2.15,'broad'],[-16.65,-11,1.32,1.5,'dark'],[-15.4,-9.1,1.12,1.47,'dark'],
    [-16,-6.9,1.44,1.52,'lime'],[-18,4.8,2.12,2.8,'broad'],[-17.2,9.15,1.46,1.67,'dark'],
    [-18.4,23,1.77,2.1,'dark'],[16.5,-10.6,1.41,1.7,'dark'],[15.2,-8.1,1.4,1.34,'copper'],
    [16.2,-5.6,1.78,2.15,'broad'],[17.5,5.45,2.2,2.5,'dark'],[15.65,8,1.61,1.91,'dark'],
    [17.61,21.28,1.9,2.2,'dark'],[19.6,22.7,1.08,1.31,'lime'],
    [-18.5,49.7,1.5,1.76,'dark'],[-18.87,52.2,1.28,1.7,'lime'],[-18.6,54.4,1.13,1.12,'copper'],
    [18.43,55,1.33,1.48,'dark'],[18.71,57.2,1.67,1.46,'lime'],[19.2,60.1,1.89,2.1,'dark']
  ]) shrub(x,groundHeight(x,z)-.10,z,r,h,kind);

  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const [x,z]=toLocal([-128+s*1.79,-13.6+j*1.1]);
      shrub(x,high-.08,z,.84,j===0?1.8:.86,j%3?'dark':'lime');
    }
    for(let j=0;j<11;j++){
      const [x,z]=toLocal([-2+s*(4.7+j*.8),14.55]);
      shrub(x,high+2.72,z,.96,1.04,'dark');
    }
    const [x,z]=toLocal([-2+4.8*s,21]);
    shrub(x,high-.31,z,.83,.86,'lime');
    for(let j=0;j<4;j++){
      const [a,b]=toLocal([-116+s*(6+j*1.26),135.85]);
      shrub(a,high-.1,b,.85,1.24,'dark');
    }
  }
  for(let i=-5;i<=5;i++){
    const [x,z]=toLocal([-2+i*.79,14.55]);
    shrub(x,high+2.72,z,.95,1.04,'dark');
    shrub(x,groundHeight(x,z),z,1.04,1.53,'broad');
  }
  // Frame the sculpture, shade the back of Mingyue and line the courts.
  for(const s of [-1,1]){
    for(const z of [-18,-12,-6]){
      plant(8.7*s,z,2.7,8.1+(z+18)*.14,'tall',true,high+.05);
      for(let j=0;j<4;j++)shrub(7.3*s,high,z+1.35*j,.93,1.16,j===1?'lime':'dark');
    }
    for(let j=0;j<7;j++){
      const [x,z]=toLocal([-2+s*(2+j*1.06),16]);
      shrub(x,groundHeight(x,z),z,1.12,1.36,j%2?'lime':'dark');
    }
  }
  for(const u of [-128,-124.6])plant(...toLocal([u,-23.5]),3.5,8.8,'broad',true);
  for(let u=-15;u<86;u+=7.6)plant(...toLocal([u,139.7]),2.5,6.5,'dark',true);
  // The Cuan garden is rotated relative to the campus. Its terrace, planter
  // rims and steps are built in museum-entrance.js. Keep the centreline clear.
  for (const s of [-1,1]) {
    const garden = (u,v,r,h,kind) => plant(...museumPoint(s*u,v),r,h,kind,true,high+.65);
    garden(4.3,-5.48,2.08,s<0?4.6:5.2,'broad');
    garden(5.75,-9.36,1.84,s<0?5.6:4.9,'dark');
    plant(...museumPoint(s*8.9,4.8),4.85,s<0?13.6:12.3,'cedar');
    for (let i=0; i<5; i++) {
      const [x,z]=museumPoint(s*(3+i*.70),-5.05-.35*(i%2));
      shrub(x,high+.994,z,.64,.78,i%2?'dark':'lime');
    }
    for (const u of [9.5,10.45]) for (const v of [1.67,2.59]) {
      const [x,z]=museumPoint(s*u,v);
      shrub(x,high+1.17,z,.67,.83,u<10?'dark':'broad');
    }
  }
}

export function buildTrees({ root, footprints }) {
  const batch=createTreeBatch(root);
  const trunks=[],perches=[];
  const walks=Object.values(tours).map(({start,points})=>{
    const {x,z}=route.find(p=>p.id===start);
    return [[x,z],...points];
  });
  const solids=[...mapPitches,...footprints].map(ring=>[...ring,ring[0]]);
  function plant(x,z,r,h,kind,wash=false,y=groundHeight(x,z)-.10,perch=false) {
    if (!inside(mapOutline,x,z) || mapPaths.some(p=>nearLine(p,x,z,3.55))) return;
    if (walks.some(p=>nearLine(p,x,z,1.45))) return;
    if (route.some(p=>Math.hypot(p.x-x,p.z-z)<4.5)) return;
    if (trunks.some(([a,b])=>Math.hypot(x-a,z-b)<4)) return;
    if (solids.some(p=>inside(p,x,z) || nearLine(p,x,z,Math.min(2.75,r*.72)))) return;
    trunks.push([x,z]);
    const run=batch.tree(x,y,z,r,h,kind,wash,perch);
    if(run)perches.push(run);
  }
  plantGardens(batch,plant);

  const artApproach=[artSite(-10,5),artSite(5,5)].map(toLocal);
  function surveyTree(u,v,r,h,seed) {
    const [x,z]=toLocal([u,v]);
    if (nearLine(artApproach,x,z,4)) return;
    const [along,front]=toMuseum(x,z);
    if (Math.abs(along)<16 && front>-15 && front<30) return;
    if (Math.abs(x)<18 && z>-35 && z<84) return;
    if (Math.hypot(u-51,v-94)<8.4 || (u>-48 && u<-17 && v>72 && v<98)) return;
    if (Math.abs(u+128)<4 && Math.abs(v+17)<12) return;
    if (u<-100 && v>96 && v<116) return;
    if (u>-25 && u<23 && v>9 && v<45) return;
    const tall = v>64 && u<0 || seed>.68;
    const kind = tall ? 'tall' : seed<-.15 ? 'dark':'broad';
    plant(x,z,r*(tall ? .88 : 1.14),h*(tall ? 1.46 : 1.19),kind,tall);
  }
  for (const o of source.objects) {
    if (o.type==='tree') surveyTree(o.x,o.y,o.r,o.h,o.seed);
  }
  // Fill only the existing aerial canopy belts. Background locations and
  // dimensions are estimates, with a larger gap at buildings and court edges.
  for (const [lo,hi,left,right] of [
    [-158,-130,-79,131],[-127,-54,-83,132],[-51,17,-132,-63],
    [26,90,-116,-32],[-34,87,59,135],[47,137,-30,58],
    [90,147,65,136],[-38,18,-4,7]
  ]) {
    for (let u=lo;u<hi;u+=7) for (let v=left;v<right;v+=7) {
      const seed=Math.sin(u*38+v*17);
      if (seed<-.42) continue;
      surveyTree(u+seed*2,v+Math.sin(v+u)*2,3.0+.62*seed,6.85+1.6*seed,seed);
    }
  }
  for (const [x,z] of trunks) footprints.push(rectangle(x,z,.44,.44));
  batch.finish();
  return perches;
}
