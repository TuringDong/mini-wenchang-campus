import { aerialHeading, mapOutline, toOverview } from '../core/plan.js';

// Same yaw convention as the walking camera. World X/Z are in metres.
// "Up" follows the campus overview, not geographic north.
export function projection({x,z,heading=aerialHeading,pitch=Math.PI/2,scale,w,h}){
  const c=Math.cos(heading),s=Math.sin(heading),k=Math.sin(pitch),lift=Math.cos(pitch);
  function point(a,b,y=0){
    const u=a-x,v=b-z;
    return [w/2+scale*(u*c-v*s),h/2+scale*((u*s+v*c)*k-y*lift)];
  }
  function ground(i,j,y=0){
    const u=(i-w/2)/scale,v=((j-h/2)/scale+y*lift)/k;
    return {x:x+u*c+v*s,z:z-u*s+v*c};
  }
  return {x,z,w,h,heading,scale,pitch,point,ground};
}

// The avatar faces +Z at zero yaw. Canvas arrows start facing up.
export function screenHeading(view,yaw){
  const a=yaw-view.heading;
  return Math.atan2(Math.sin(a),-Math.cos(a)*Math.sin(view.pitch));
}

export function overview(heading=aerialHeading,pitch=Math.PI/2){
  const pts=mapOutline.map(([x,z])=>toOverview(x,z,heading));
  const width=Math.max(...pts.map(([u])=>Math.abs(u)))*2;
  const height=Math.max(...pts.map(([,v])=>Math.abs(v)))*2;
  return {width,height:height*Math.sin(pitch)+45*Math.cos(pitch)};
}
