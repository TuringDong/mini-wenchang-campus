// Approximate sky occlusion from the existing mesh in building-local metres.
// Rasterize projecting slabs once at load time, before any LOD cuts. The
// temporary grid is discarded after tinting the vertical faces.
export function shadeOverhangs(g) {
  if (!g.boundingBox) g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  const {position:p,normal:n,color}=g.attributes;
  const ids=g.index?.array;
  const cells=5, stride=Math.ceil((max.x-min.x)*cells)+8;
  // Stack heights in typed blocks instead of creating one JS array per
  // occupied cell. Zero is reserved for an empty list.
  const grid=new Uint32Array(stride*(Math.ceil((max.z-min.z)*cells)+8));
  const heights=[],links=[];
  let used=0;
  function insert(cell,h){
    const id=++used,block=id>>>15,slot=id&32767;
    if(!heights[block]){
      heights.push(new Float64Array(32768));
      links.push(new Uint32Array(32768));
    }
    heights[block][slot]=h;
    links[block][slot]=grid[cell];
    grid[cell]=id;
  }
  const u=i=>(p.getX(i)-min.x)*cells+3;
  const v=i=>(p.getZ(i)-min.z)*cells+3;
  const count=ids?.length ?? p.count;
  for(let i=0;i<count;i+=3){
    const a=ids?ids[i]:i, b=ids?ids[i+1]:i+1, c=ids?ids[i+2]:i+2;
    if(Math.abs(n.getY(a))<.91)continue;
    const x=u(a),z=v(a), dx=u(b)-x,dz=v(b)-z, ex=u(c)-x,ez=v(c)-z;
    const det=dx*ez-dz*ex;
    if(Math.abs(det)<.5)continue;
    const x1=Math.floor(x+Math.max(0,dx,ex)), z1=Math.floor(z+Math.max(0,dz,ez));
    const y=p.getY(a),dy=p.getY(b)-y,ey=p.getY(c)-y;
    for(let j=Math.ceil(z+Math.min(0,dz,ez));j<=z1;j++){
      for(let k=Math.ceil(x+Math.min(0,dx,ex));k<=x1;k++){
        const s=((k-x)*ez-(j-z)*ex)/det,t=((j-z)*dx-(k-x)*dz)/det;
        if(s>=0 && t>=0 && s+t<=1)insert(j*stride+k,y+s*dy+t*ey);
      }
    }
  }
  // Probe on the exposed side to avoid darkening walls from interior floors.
  for(let i=0;i<p.count;i++){
    if(Math.abs(n.getY(i))>.35)continue;
    let coverage=0;
    for(let j=1;j<=3;j++){
      const x=Math.round(u(i)+j*n.getX(i)),z=Math.round(v(i)+j*n.getZ(i));
      let id=grid[z*stride+x],gap=1.65;
      while(id){
        const block=id>>>15,slot=id&32767;
        const d=heights[block][slot]-p.getY(i);
        if(d>.025 && d<gap)gap=d;
        id=links[block][slot];
      }
      coverage+=1-gap/1.65;
    }
    const k=1-.105*coverage;
    color.setXYZ(i,color.getX(i)*k,color.getY(i)*k,color.getZ(i)*k);
  }
}
