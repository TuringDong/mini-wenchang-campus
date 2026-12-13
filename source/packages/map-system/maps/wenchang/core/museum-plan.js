// The surveyed north hall starts at (-65, 86). The garden extends south.
const angle=.46-Math.PI/2;
const c=Math.cos(angle),s=Math.sin(angle);
const origin=[-4.122524707338158,-159.35529716095573]; // survey (-65,85)
const terrace=.65;
const stairRun=2.75;
export const museumCamera=[-angle,.14,13.7];
export function museumPoint(x,z){
  return [origin[0]+c*x-s*z,origin[1]+s*x+c*z];
}
export function toMuseum(x,z){
  const a=x-origin[0],b=z-origin[1];
  return [c*a+s*b,-s*a+c*b];
}
export function museumGroundOffset(x,z){
  const [u,v]=toMuseum(x,z);
  if(v < -14.7 || v > stairRun || Math.abs(u)>11.4)return 0;
  if(v<=.64)return terrace;
  if(Math.abs(u)>8.3)return 0;
  return terrace*(stairRun-v)/(stairRun-.64);
}
export { angle, origin, terrace, stairRun };
