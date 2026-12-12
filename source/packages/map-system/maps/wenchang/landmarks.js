import {toLocal, terrainElevation, tau} from './plan.js';

export function addLandmarks({walls, namePlate, footprints, fill}){
  const solid=(wall,roof=wall)=>({wall,roof,style:'solid'});
  const red=solid('#973f2d'),stone=solid('#c5bdab'),tile=solid('#b66428','#dc903e');
  function volume(points,bottom,top,mat,block=false){
    const ring=points.map(toLocal);
    walls(ring,bottom,top,mat);
    if(block)footprints.push(ring);
  }
  function slab(u,v,w,d,lo,hi,mat,block=false){
    volume([[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]],lo,hi,mat,block);
  }
  // Glass bridge spans the lane. Only the wings touch the ground.
  volume([[37,47],[48,45.9],[49,55.6],[38,57.3]],4.6,18.8,
    {style:'glass',wall:'#324754',trim:'#728d96',glass:'#29465e',roof:'#e1ded3'});
  // Raised blue roof and recessed upper storey of the sports hall.
  slab(-17,-44,36,29,11,15.4,{style:'plain',wall:'#945343',trim:'#eee9de',glass:'#526e77',roof:'#9ed3eb'});
  slab(-17,-44,37,30,15.4,15.85,solid('#e4eceb','#89cbee'));
  for(let u=-33;u<1;u+=4)slab(u,-44,.13,30,15.85,15.96,solid('#bbdfeb'));
  // South entrance on Beiyuan Road.
  for(const u of [-121,-111])slab(u,134,1.3,1.5,0,4.1,stone,true);
  slab(-116,134,12,1.65,4.1,4.75,solid('#794435'));
  // Museum side hall. A colonnade faces the tiled courtyard.
  for(let v=74;v<=94;v+=4)slab(-21.6,v,.36,.36,0,4.55,red,true);
  slab(-21.9,84,3.4,21,4.55,4.96,tile);
  slab(-21.9,84,3.2,21,0,.36,stone);
  slab(-20.05,84,.5,7,0,.24,stone);
  slab(-19.55,84,.5,7,0,.12,stone);
  for(let u=-43;u<=-25;u+=4)slab(u,95,.32,.32,0,3.3,red,true);
  slab(-34,95,21,2.5,3.3,3.7,tile);
  // Garden pavilion between the classroom wing and the courts.
  const garden=(r,i)=>[51+r*Math.cos(i*tau/8),94+r*Math.sin(i*tau/8)];
  const ring=Array.from({length:8},(_,i)=>garden(4.5,i));
  volume(ring,0,.25,stone);
  const vertex=(p,h)=>{const [x,z]=toLocal(p);return [x,terrainElevation(x,z)+h,z]};
  for(let i=0;i<8;i++){
    slab(...garden(3.3,i),.28,.28,.25,3.75,red,true);
    const a=vertex(garden(5,i),3.95),b=vertex(garden(5,i+1),3.95);
    const mid=vertex(garden(4.6,i+.5),3.45),peak=vertex([51,94],6.1);
    fill([a,mid,peak],'#db9044');fill([mid,b,peak],'#ba6a2d');
  }
  // Roadside portals indicate the parking level below the basketball courts.
  // The interior is not surveyed or accessible in this exterior walkthrough.
  for(const [u,v,sign,dir] of [[79,-51,'地下停车场入口',1],[18,-40,'地下停车场出口',-1]]){
    const gray=solid('#9fa9ab');
    slab(u,v,1,7.6,0,3.3,solid('#273239'),true);
    for(const s of [-1,1])slab(u+dir*1.4,v+s*3.7,3.9,.4,0,3.4,gray,true);
    slab(u+dir*1.4,v,4.1,8,3.3,3.65,gray);
    slab(u+dir*3.42,v,.18,8,2.65,3.6,solid('#245970'));
    const [x,z]=toLocal([u+dir*3.54,v]);
    namePlate(sign,x,terrainElevation(x,z)+3.1,z,6.5,1.32,'#ffffff',false,-.46+(dir<0?Math.PI:0));
  }
}
