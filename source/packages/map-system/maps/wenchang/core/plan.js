import { standOrigin, standHeight } from './stand-plan.js';
import { blocks, campus, courtBanks, paths, track } from './layout.js';
import { artOrigin, artHeight } from './art-plan.js';
import { rixinOffset } from './rixin-plan.js';
import { museumGroundOffset } from './museum-plan.js';

const worldAngle = -.46;
const ca = Math.cos(worldAngle), sa = Math.sin(worldAngle);
export const tau = Math.PI * 2;
export const zShift = -10;
export const high = 1.44;
export const bounds = { minX:-167,maxX:204,minZ:-278,maxZ:115 };
export function toLocal([x,y]) {
  return [(x-67)*sa-(y-15)*ca,(x-67)*ca+(y-15)*sa+zShift];
}
export const mapOutline = campus.map(toLocal);
export const mapBuildings = blocks.map(block => block.ring.map(toLocal));
export const mapPitches = [track, ...courtBanks.map(bank => bank.ring)].map(p => p.map(toLocal));
export const mapPaths = paths.map(p => p.map(toLocal));

// This heading puts the library on the left and the entrance in the foreground.
export const aerialHeading = worldAngle - .13;
export const aerialCenter = toLocal([24, 9]);
export function toOverview(x,z,heading=aerialHeading) {
  const dx=x-aerialCenter[0], dz=z-aerialCenter[1];
  return [dx*Math.cos(heading)-dz*Math.sin(heading),dx*Math.sin(heading)+dz*Math.cos(heading)];
}

// Buildings and paving follow the ramp. Walking also follows the museum steps.
export function terrainElevation(_x,z) {
  return z>=47 ? 0 : z<=37 ? high : high*(47-z)/10;
}
export const plazaCenter=toLocal([-2,26]);
export const plazaRadius=14;
const stage=toLocal([-2,20]);
export const plazaDepth=.96;
export function plazaOffset(x,z){
  const r=Math.hypot(x-plazaCenter[0],z-plazaCenter[1]);
  if(r>=plazaRadius)return 0;
  if(r>=11.6)return -.16*Math.ceil((plazaRadius-r)/.4);
  const d=Math.hypot(x-stage[0],z-stage[1]);
  return -plazaDepth+(d<4.8?.12*Math.min(3,Math.ceil((4.8-d)/.36)):0);
}

const pavilionCenter=toLocal([-128,-17]);
function pavilionOffset(x,z){
  const dx=x-pavilionCenter[0],dz=z-pavilionCenter[1];
  const u=Math.abs(dx*sa+dz*ca),v=Math.abs(-dx*ca+dz*sa);
  if(v<=2 && Math.sqrt(3)*u+v<=4)return .49;
  if(u<=.775 && v<2.96)return .38-.115*Math.floor((v-2)/.32);
  return 0;
}
const [standX,standZ]=toLocal(standOrigin);
const [artX,artZ]=toLocal(artOrigin);
const rixinOrigin = toLocal([-150,68]);
export function groundHeight(x,z) {
  const dx=x-rixinOrigin[0], dz=z-rixinOrigin[1];
  const entrance=rixinOffset(dx*sa+dz*ca,dx*ca-dz*sa);
  const ax=x-artX,az=z-artZ;
  const porch=artHeight(ax*sa+az*ca,-ax*ca+az*sa);
  const sx=x-standX,sz=z-standZ;
  const stand=standHeight(sx*sa+sz*ca,-sx*ca+sz*sa);
  return terrainElevation(x,z) + stand + porch + entrance + plazaOffset(x,z) + pavilionOffset(x,z) + (z<=37 ? museumGroundOffset(x,z) : 0);
}

export function rectangle(x,z,w,d,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
    .map(([u,v])=>[x+c*u-s*v,z+s*u+c*v]);
}
export function circle(x,z,r,n=40) {
  return Array.from({length:n},(_,i)=>[x+r*Math.cos(tau*i/n),z+r*Math.sin(tau*i/n)]);
}
