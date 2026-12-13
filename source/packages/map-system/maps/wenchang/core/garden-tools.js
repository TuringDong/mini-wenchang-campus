import { circle, high, toLocal } from './plan.js';

// Work in metres along the survey axes. +v is south.
export function gardenTools({fill,walls,footprints,namePlate},u,v){
  const pos=(x,z)=>toLocal([u+x,v+z]);
  const point=([x,y,z])=>{const [a,b]=pos(x,z);return [a,y+high,b]};
  const face=(points,color)=>fill(points.map(point),color);
  function solid(ring,lo,hi,color,block=false){
    walls(ring,lo,hi,{style:'solid',wall:color,roof:color});
    if(block)footprints.push(ring);
  }
  function box(x,z,w,d,lo,hi,color,block){
    solid([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>pos(x+a*w/2,z+b*d/2)),lo,hi,color,block);
  }
  function post(x,z,r,lo,hi,color,block,n=16){
    solid(circle(...pos(x,z),r,n),lo,hi,color,block);
  }
  function sign(text,x,y,z,w,h,vertical=false,color='#ffe09b'){
    namePlate(text,...point([x,y,z]),w,h,color,vertical,-Math.PI/2-.46);
  }
  // Square rails, including sloping rafters and the folding gate.
  function rail(a,b,width,color){
    const dx=b[0]-a[0], dz=b[2]-a[2], len=Math.hypot(dx,dz);
    const edge=([x,y,z],i)=>{
      const offset=(i===1||i===2?-1:1)*width/(2*len);
      return [x+offset*dz,y+(i%4<2?1:-1)*width/2,z-offset*dx];
    };
    for(let i=0;i<4;i++)face([edge(a,i),edge(b,i),edge(b,i+1),edge(a,i+1)],color);
  }
  return {box,post,sign,face,rail,pos};
}
