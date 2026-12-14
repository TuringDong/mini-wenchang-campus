import { courtBanks, track } from '../core/layout.js';
import { toLocal, terrainElevation } from '../core/plan.js';

// Keep the fence outside the playable markings. Breaks are walkway estimates.
export function buildFences({ fill, footprints, walls }) {
  function span(a,b,h) {
    const dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy);
    const point=(d,offset=0)=>toLocal([a[0]+(dx*d-dy*offset)/len,a[1]+(dy*d+dx*offset)/len]);
    footprints.push([point(0,-.09),point(len,-.09),point(len,.09),point(0,.09)]);
    function corner(d,y) {
      const [x,z]=point(d);
      return [x,terrainElevation(x,z)+y,z];
    }
    function strip(start,end,low,high,color) {
      fill([corner(start,low),corner(end,low),corner(end,high),corner(start,high)],color);
    }
    const bays=Math.ceil(len/3);
    for(let i=0;i<bays;i++){
      const d=i*len/bays;
      strip(d,d+.095,0,h+.1,'#15513f');
      for(let j=1;j<10;j++){
        const wire=d+j*len/(10*bays);
        strip(wire,wire+.014,.1,h,'#387c61');
      }
    }
    for(let y=.14;y<h-.05;y+=.29)strip(0,len,y,y+.015,'#387c61');
    strip(0,len,h-.06,h,'#15513f');
  }
  function fence(ring,h,gaps){
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length];
      const lerp=t=>a.map((x,j)=>x+(b[j]-x)*t);
      if(!gaps[i])return span(a,b,h);
      const [start,end]=gaps[i];
      if(start>0)span(a,lerp(start),h);
      if(end<1)span(lerp(end),b,h);
    });
  }
  const courts=courtBanks.find(bank=>bank.id==='east').ring;
  fence(courts.map(([u,v])=>[49+(u-49)*1.035,-42+(v+42)*1.05]),4,
    {0:[.41,.49],3:[.09,.22]});
  // Keep the west side open in front of the art building. The two narrow
  // breaks in the long east straight flank the existing west-facing seats.
  const rim=track.map(([u,v])=>[-90+(u+90)*1.032,v+(v>0 ? .32 : -.7)]);
  function gatePost([u,v],height){
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>toLocal([u+.12*x,v+.12*y]));
    walls(ring,0,height,{wall:'#175c49',roof:'#bfcac4'});
    footprints.push(ring);
  }
  // Leave the frontage of the art building open all the way to the north wall.
  for(const i of [4,6,20,22,25,33])gatePost(rim[i],2.68);
  rim.forEach((a,i)=>{
    const b=rim[(i+1)%rim.length];
    if(i===rim.length-1){
      const at=v=>[a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]),v];
      for(const v of [-38.5,-35.5,-3.5,-.5])gatePost(at(v),2.62);
      span(a,at(-38.5),2.5);
      span(at(-35.5),at(-3.5),2.5);
      span(at(-.5),b,2.5);
    } else if(i>=33 && i<42){
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const dx=(b[1]-a[1])*.14/len,dy=(a[0]-b[0])*.14/len;
      const ring=[[a[0]+dx,a[1]+dy],[b[0]+dx,b[1]+dy],
        [b[0]-dx,b[1]-dy],[a[0]-dx,a[1]-dy]].map(toLocal);
      walls(ring,0,2,{wall:'#c6c2b6',roof:'#727976'});
      footprints.push(ring);
    } else if(!(i>=4&&i<6 || i>=20&&i<22 || i>=25&&i<33)){
      span(a,b,2.5);
    }
  });
}
