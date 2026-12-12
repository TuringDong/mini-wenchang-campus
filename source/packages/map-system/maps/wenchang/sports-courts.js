import { courtBanks } from './layout.js';
import { toLocal, tau } from './plan.js';

// Draw into the shared pavement canvas, including all markings, so the lines
// remain visible at a distance without coplanar meshes. Interpolate both edges
// to follow the trapezoidal sites alongside the two classroom wings.
export function addCourts(layers) {
  const lerp = (a,b,t) => a.map((x,i)=>x+(b[i]-x)*t);
  for (const {id,ring,count,orange} of courtBanks) {
    const [a,b,c,d] = ring.map(toLocal);
    const bank = (s,t) => lerp(lerp(a,b,s),lerp(d,c,s),t);
    layers.push({path:[a,b,c,d],color:id==='front'?'#346cb2':'#4f8fa9',order:.12});
    for (let i=0; i<count; i++) {
      const warm=orange.includes(i);
      const point = id==='front'
        ? (x,y) => bank((i+.5+y*.94)/count,.5+x*.91)
        : (x,y) => bank((i+.5+x*.92)/count,.5+y*.90);
      const rect = (l,t,r,bottom) => [point(l,t),point(r,t),point(r,bottom),point(l,bottom)];
      const line = path => layers.push({path,width:.22,color:'#fff3d7',order:.15});
      const court = rect(-.5,-.5,.5,.5);
      layers.push({path:court,color:warm?'#db9265':'#3ca492',order:.13});
      line([...court,court[0]]);
      line([point(-.5,0),point(.5,0)]);
      if (warm) {
        for (const s of [-1,1]) line([point(-.5,s*.17),point(.5,s*.17)]);
        continue;
      }
      const arc = (cx,cy,rx,ry,start,sweep) => Array.from({length:33},(_,j)=>{
        const angle=start+sweep*j/32;
        return point(cx+rx*Math.cos(angle),cy+ry*Math.sin(angle));
      });
      line(arc(0,0,.104,.064,0,tau));
      for (const s of [-1,1]) {
        const key=rect(-.15,s*.5,.15,s*.30);
        layers.push({path:key,color:'#d8805b',order:.14});
        line([...key,key[0]]);
        line(arc(0,s*.30,.113,.067,0,tau));
        line(arc(0,s*.46,.413,.231,0,-s*Math.PI));
      }
    }
  }
}
