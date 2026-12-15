// Follow the former canopy's long edge (-0.56, 27.994). Positive d faces the track.
export const standOrigin=[-50.10,-19];
const c=1/Math.hypot(1,.02), s=.02*c;
export function standSite(x,d){
  return [standOrigin[0]-s*x-c*d,standOrigin[1]+c*x-s*d];
}

export function standHeight(u,v){
  const x=Math.abs(c*v-s*u), d=-c*u-s*v;
  if(x>14||d>4||d< -4)return 0;
  if(x<=12.6||d<=-1.76)return 2.88;
  return .16*Math.ceil((4-d)/.32);
}

export function standFootprints(toLocal){
  const rings=[];
  // Short segments keep the game's axis-aligned collision boxes close to the rails.
  function rect(a,b,d,e){
    rings.push([[a,d],[b,d],[b,e],[a,e]].map(([x,y])=>toLocal(standSite(x,y))));
  }
  // Tiled piers at the rear of the platform.
  for(let i=-23;i<23;i++)rect(i*.5,(i+1)*.5,-4.67,-4);
  rect(-9,9,-4,.7);
  for(const s of [-1,1])for(let i=0;i<5;i++)rect(s*9,s*10.5,-4+i*.94,-4+(i+1)*.94);
  for(let i=-21;i<21;i++)rect(i*.5,(i+1)*.5,.7,1.7);
  for(let i=-25;i<25;i++)rect(i*.5,(i+1)*.5,3.89,4);
  for(const s of [-1,1]){
    for(let i=0;i<32;i++){
      const d=4-i*.25;
      if(d<=1.75)rect(s*10.5,s*11.4,d-.25,Math.min(d,1.7));
      rect(s*13.8,s*14,d-.25,d);
      if(i<23)rect(s*12.54,s*12.62,Math.max(-1.76,d-.25),d);
    }
    for(let j=0;j<5;j++)rect(s*(11.4+j*.52),s*(11.92+j*.52),-4,-3.9);
  }
  rect(-1.05,-.95,2.18,2.28);
  return rings;
}
