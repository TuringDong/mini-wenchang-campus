import { blocks, campus, courtBanks, paths, track } from './layout.js';
import { museumGroundOffset } from './museum-entrance.js';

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
export function groundHeight(x,z) {
  return terrainElevation(x,z) + (z<=37 ? museumGroundOffset(x,z) : 0);
}

export function rectangle(x,z,w,d,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
    .map(([u,v])=>[x+c*u-s*v,z+s*u+c*v]);
}
export function circle(x,z,r,n=40) {
  return Array.from({length:n},(_,i)=>[x+r*Math.cos(tau*i/n),z+r*Math.sin(tau*i/n)]);
}
