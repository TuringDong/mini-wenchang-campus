import { courtBanks } from '../core/layout.js';
import { toLocal, tau } from '../core/plan.js';

// Draw into the shared pavement canvas, including all markings, so the lines
// remain visible at a distance without coplanar meshes. Interpolate both edges
// to follow the trapezoidal sites alongside the two classroom wings.
export function addCourts(layers) {
  const lerp = (a,b,t) => a.map((x,i)=>x+(b[i]-x)*t);
  for (const {id,ring,count,orange,longitudinal} of courtBanks) {
    const [a,b,c,d] = ring.map(toLocal);
    const bank = (s,t) => lerp(lerp(a,b,s),lerp(d,c,s),t);
    layers.push({path:[a,b,c,d],color:longitudinal?'#346cb2':'#4f8fa9',order:.12});
    for (let i=0; i<count; i++) {
      const south=id==='north-garden';
      const warm=orange.includes(i);
      const point = longitudinal
        ? (x,y) => bank((i+.5+y*.94)/count,.5+x*.91)
        : (x,y) => bank((i+.5+x*.92)/count,.5+y*.90);
      const rect = (l,t,r,bottom) => [point(l,t),point(r,t),point(r,bottom),point(l,bottom)];
      const line = path => layers.push({path,width:.22,color:'#fff3d7',order:.15});
      const court = rect(-.5,-.5,.5,.5);
      layers.push({path:court,color:south?(warm?'#386fa3':'#277e71'):warm?'#db9265':'#3ca492',order:.13});
      line([...court,court[0]]);
      line([point(-.5,0),point(.5,0)]);
      if (warm) {
        if(south){
          const pad=rect(-.32,-.39,.32,.39);
          layers.push({path:pad,color:'#dd8272',order:.14});
          layers.push({path:rect(-.32,-.13,.32,.13),color:'#b75e55',order:.145});
          line([...pad,pad[0]]);
          for(const s of [-1,1])line([point(-.32,s*.13),point(.32,s*.13)]);
          continue;
        }
        for (const s of [-1,1]) line([point(-.5,s*.17),point(.5,s*.17)]);
        continue;
      }
      const arc = (cx,cy,rx,ry,start,sweep) => Array.from({length:33},(_,j)=>{
        const angle=start+sweep*j/32;
        return point(cx+rx*Math.cos(angle),cy+ry*Math.sin(angle));
      });
      const center=arc(0,0,.104,.064,0,tau);
      if(south)layers.push({path:center,color:'#d87d6c',order:.14});
      line(center);
      for (const s of [-1,1]) {
        const key=south? [point(-.15,s*.5),point(.15,s*.5),...arc(0,s*.30,.15,.095,0,-s*Math.PI)] : rect(-.15,s*.5,.15,s*.30);
        layers.push({path:key,color:'#d8805b',order:.14});
        line([...key,key[0]]);
        line(arc(0,s*.30,.113,.067,0,tau));
        line(arc(0,s*.46,.413,.231,0,-s*Math.PI));
      }
    }
  }
}
