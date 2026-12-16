import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world, checkSegments } from './helpers.mjs';
import { trackGates } from '../packages/map-system/maps/wenchang/terrain/fences.js';
import { paths, track, walkwayWidths } from '../packages/map-system/maps/wenchang/core/layout.js';

test('Both east track gates have continuous pedestrian access from the campus paths',()=>{
  assert.equal(trackGates.length,2);
  for(const {approach,posts,pavement,total} of trackGates){
    const [[x,y],[end,v]]=approach;
    assert.equal(y,v);
    // The entire mouth meets a paved lane, without relying on its shoulder.
    assert.ok(paths.some(path=>path.slice(1).some(([u,w],i)=>{
      const [a,b]=path[i], dx=u-a, dy=w-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
      return Math.hypot(x-a-t*dx,y-b-t*dy)+total/2<=walkwayWidths(path).pavement/2;
    })));
    const [a,b]=track.at(-1), [c,d]=track[0];
    assert.ok(end<a+(v-b)*(c-a)/(d-b));
    for(const [u,w] of posts){
      assert.ok(Math.abs(w-v)>=total/2+.12);
      assert.ok(world.isBlocked(...map.toLocal([u,w]),.1));
    }
    for(const offset of [-1,0,1]){
      const line=approach.map(([u,w])=>map.toLocal([u,w+offset*(pavement/2-.32)]));
      checkSegments(line,(px,pz)=>world.isBlocked(px,pz,.32),'track approach');
    }
  }
});

test('球场围网使用单批次透明网格，远景按覆盖率过滤',()=>{
  const panels=world.root.children.filter(o=>o.name==='球场围网');
  assert.equal(panels.length,1);
  const [{material,geometry}]=panels;
  assert.ok(material.transparent && !material.depthWrite && material.forceSinglePass);
  assert.ok(material.map.generateMipmaps && material.map.anisotropy>1);
  const {data,width,height}=material.map.image;
  let coverage=0;
  for(let i=3;i<data.length;i+=4)coverage+=data[i]/255;
  assert.ok(coverage/(width*height)>.08 && coverage/(width*height)<.11);
  assert.equal(geometry.attributes.uv.count,geometry.attributes.position.count);
  assert.ok(geometry.attributes.uv.array.every(Number.isFinite));
});
