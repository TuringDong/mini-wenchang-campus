import { toLocal, terrainElevation } from '../core/plan.js';

export function addCourtyardDetails({walls,footprints,fill}){
  function part(u,v,w,d,lo,hi,color,solid=false){
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>toLocal([u+x*w/2,v+y*d/2]));
    walls(ring,lo,hi,{wall:color,roof:color});
    if(solid)footprints.push(ring);
  }
  // Estimated number of tables on the apron beyond the last basketball court.
  for(const v of [110,116,122]){
    const u=91;
    part(u,v,1.525,2.74,.70,.76,'#306baf',true);
    part(u,v,1.58,.025,.76,.915,'#233843');
    part(u,v,.016,2.72,.76,.769,'#f3f2e8');
    for(const s of [-1,1]){
      part(u+s*.75,v,.02,2.74,.76,.77,'#f3f2e8');
      for(const t of [-1,1])part(u+s*.58,v+t*1.05,.07,.07,0,.7,'#283a42');
    }
  }
  // Road-facing public phones along Yifu's north side.
  for(const u of [1,2.4,3.8]){
    part(u,72,1.25,.9,0,.16,'#707878',true);
    part(u,72.39,1.18,.09,.16,2.21,'#306957');
    for(const s of [-1,1]){
      part(u+s*.56,72,.06,.75,.16,2.21,'#86ada7');
      part(u+s*.56,71.61,.08,.08,.16,2.21,'#20604a');
    }
    part(u,72,1.33,1.1,2.21,2.39,'#21654e');
    part(u,71.44,.85,.04,2.23,2.36,'#e3ece0');
    part(u,72.21,.42,.22,1.03,1.57,'#c6cebf');
    part(u-.17,72.06,.08,.10,1.1,1.52,'#223534');
    part(u+.06,72.09,.2,.03,1.31,1.47,'#354b49');
  }
  for(let i=0;i<28;i++){
    const u=6+i*.48,v=73+Math.sin(i*4)*.34,h=2.9+.65*Math.sin(i*7);
    part(u,v,.07,.07,0,h,'#788742');
    const [x,z]=toLocal([u,v]);
    for(let j=0;j<10;j++){
      const a=j*2.4+i, y=terrainElevation(x,z)+h-j*.18;
      const leaf=(r,b)=>[x+r*Math.cos(a)-b*Math.sin(a),y+r*(.4-r*.55),z+r*Math.sin(a)+b*Math.cos(a)];
      fill([leaf(0,0),leaf(.4,.12),leaf(.88,0),leaf(.4,-.12)],j%2?'#57803d':'#799a4d');
    }
  }
}
