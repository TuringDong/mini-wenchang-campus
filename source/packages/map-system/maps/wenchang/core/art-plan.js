// Local x runs from left to right facing the building, d points to the track.
// Survey points 6 and 7 span the entrance. The wings turn back at both ends.
export const artOrigin=[-128.2,-60.85];
const length=Math.hypot(9.2,8.1);
const c=9.2/length, s=8.1/length;
export function artSite(x,d){
  return [artOrigin[0]+x*c+d*s,artOrigin[1]-x*s+d*c];
}

export function artHeight(u,v){
  const x=u*c-v*s, d=u*s+v*c;
  if(Math.abs(x)<=5.65&&d>=-3.45&&d<=2.1)return 1.05;
  if(Math.abs(x)<=4.5&&d>2.1&&d<4.55)return .15*Math.ceil((4.55-d)/.35);
  return 0;
}

export function artFootprints(toLocal){
  const rings=[];
  function add(...points){rings.push(points.map(([x,d])=>toLocal(artSite(x,d))));}
  add([-24.94,-7.23],[-7.31,-29.68],[23.53,-6],[16.96,3.14],
    [8.9,-3.15],[6.13,0],[5.6,-3.45],[-5.6,-3.45],[-6.13,0],[-9.32,4.38]);
  add([-21.57,-4.72],[-18.36,-2.34],[-19.64,-.61],[-22.85,-3]);
  for(const x of [-5.05,-2.35,2.35,5.05]){
    add(...Array.from({length:12},(_,i)=>[x+.36*Math.cos(i*Math.PI/6),1.35+.36*Math.sin(i*Math.PI/6)]));
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=side*(6.25+i*1.45),d=side<0?4.55+i*.41:2.58-i*.35;
      add(...Array.from({length:12},(_,j)=>[x+.77*Math.cos(j*Math.PI/6),d+.77*Math.sin(j*Math.PI/6)]));
    }
    const a=side*4.5,b=side*4.68;
    add([a,2.1],[b,2.1],[b,4.55],[a,4.55]);
    add([side*5.5,-3.45],[side*5.65,-3.45],[side*5.65,2.1],[side*5.5,2.1]);
  }
  return rings;
}
