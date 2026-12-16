import {inspectBuildings,describeLevels} from '../buildings/measure.js';
// Offline diagnostics. Run with Node, without adding the audit to the game bundle.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWenchangWorld,route,tours,toLocal } from '../wenchang-world.js';
import { paths,walkwayWidths } from '../core/layout.js';
import { trackGates } from '../terrain/fences.js';

export function inspectGeometry(root){
  return ['日新楼','食堂','主席台','艺术楼','操场北侧老楼'].map(name=>{
    let triangles=0,bytes=0,fullPrecision=0;
    const buffers=new Set();
    root.getObjectByName(name).traverse(({geometry:g})=>{
      if(!g)return;
      triangles+=(g.index ?? g.attributes.position).count/3;
      for(const a of [...Object.values(g.attributes),g.index]){
        if(!a || buffers.has(a.array.buffer))continue;
        buffers.add(a.array.buffer);
        bytes+=a.array.buffer.byteLength;
        fullPrecision+=a.normalized ? a.array.length*4 : a.array.buffer.byteLength;
      }
    });
    return {name,triangles,bytes,fullPrecision};
  });
}

export function inspectAccess(world){
  const results=[];
  const stop=id=>{
    const {x,z}=world.teleports[id];
    return [x,z];
  };
  function scan(name,line,margin=0){
    let length=0,samples=0,hits=0,first=null;
    const probe=(x,z)=>{
      samples++;
      if(world.isBlocked(x,z,.32)){
        hits++;
        first??=[x,z];
      }
    };
    if(line.length===1)probe(...line[0]);
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
      const len=Math.hypot(dx,dz);
      if(!len){probe(x,z);continue;}
      length+=len;
      const steps=Math.ceil(len/.125);
      for(let j=0;j<=steps;j++){
        const u=x+dx*j/steps,v=z+dz*j/steps;
        probe(u,v);
        if(margin>0){
          probe(u+dz*margin/len,v-dx*margin/len);
          probe(u-dz*margin/len,v+dx*margin/len);
        }
      }
    }
    results.push({name,length,samples,hits,first});
  }
  for(const {id,name} of route)scan('地标·'+name,[stop(id)]);
  for(const [id,t] of Object.entries(tours))scan('导览·'+id,[stop(t.start),...t.points]);
  paths.forEach((line,i)=>scan('步道·'+(i+1),line.map(toLocal),walkwayWidths(line).pavement/2-.32));
  trackGates.forEach(({approach,pavement},i)=>scan('场门·'+(i+1),approach.map(toLocal),pavement/2-.32));
  return results;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=process.argv[2];
  if(!dir)throw Error('node audit.mjs <output-directory>');
  const world=buildWenchangWorld();
  const buildings=inspectGeometry(world.root), access=inspectAccess(world);
  mkdirSync(dir,{recursive:true});
  function csv(file,rows){
    writeFileSync(join(dir,file),'\ufeff'+rows.map(row=>row.join(',')).join('\r\n'));
  }
  csv('geometry.csv',[['建筑','三角面','几何缓冲字节','还原浮点属性字节','节省字节'],
    ...buildings.map(b=>[b.name,b.triangles,b.bytes,b.fullPrecision,b.fullPrecision-b.bytes])]);
  csv('access.csv',[['对象','折线长度米','探测次数','阻挡次数','首个阻挡x','首个阻挡z'],
    ...access.map(r=>[r.name,r.length.toFixed(2),r.samples,r.hits,...(r.first??[null,null]).map(x=>x?.toFixed(3)??'')])]);
  const measurements=inspectBuildings(world.root);
  csv('buildings.csv',[['建筑','外包宽米','外包深米','地上高米','楼层说明','分区窗带下缘米','日新楼分区楼板数','核验'],
    ...measurements.map(b=>[b.name,...[0,1,2].map(i=>b.size[i]?.toFixed(3)),describeLevels(b),
      b.sections.map(s=>s.label+' '+s.bands.map(y=>y.toFixed(3)).join('/')).join(' | '),
      b.sections.map(s=>s.decks).filter(n=>n!==null).join('/'),b.issues.join('、')||'通过'])]);
  const failures=measurements.filter(b=>b.issues.length);
  if(failures.length){console.error(failures);process.exitCode=1;}
  const blocked=access.filter(r=>r.hits);
  console.log({objects:access.length,samples:access.reduce((n,r)=>n+r.samples,0),blocked});
  if(blocked.length)process.exitCode=1;
}
