import assert from 'node:assert/strict';
import test from 'node:test';
import { world,map,checkSegments } from './helpers.mjs';
import { inspectAccess,inspectGeometry } from '../packages/map-system/maps/wenchang/specs/audit.mjs';
import { paths,northWalkway,walkwayWidths } from '../packages/map-system/maps/wenchang/core/layout.js';
import { createCollision,inside } from '../packages/map-system/maps/wenchang/core/collision.js';

test('步道两侧、导览路线与地标落点均可通行',()=>{
  const scans=inspectAccess(world);
  assert.equal(scans.length,map.route.length+Object.keys(map.tours).length+paths.length+2);
  assert.deepEqual(scans.filter(r=>r.hits),[]);
  for(const line of paths.filter(p=>p===northWalkway || p.at(-1)===northWalkway[0])){
    const r=walkwayWidths(line).total/2;
    checkSegments(line.map(map.toLocal),(x,z)=>{
      for(let j=0;j<32;j++){
        const a=j*Math.PI/16;
        if(world.isBlocked(x+r*Math.cos(a),z+r*Math.sin(a),0))return true;
      }
      return false;
    },'北侧步道路肩');
  }
});

test('碰撞分区与原多边形检测一致，覆盖负坐标、边界和窄墙',()=>{
  const rings=[
    [[-9,-8.02],[12,-8.02],[12,-7.98],[-9,-7.98]],
    [[-16,-16],[0,-15],[10,9],[-18,8]],
    [[16,-1],[17,0],[16,1]]
  ];
  const {isObstructed}=createCollision(rings);
  for(const r of [0,.32,2.45,9]){
    for(let x=-20;x<=20;x+=.5)for(let z=-18;z<=12;z+=.5){
      const expected=[[0,0],[r,0],[-r,0],[0,r],[0,-r]]
        .some(([dx,dz])=>rings.some(ring=>inside(ring,x+dx,z+dz)));
      assert.equal(isObstructed(x,z,r),expected);
    }
  }
});

test('五栋建筑保留浮点位置与纹理坐标，压缩法线和颜色',()=>{
  for(const b of inspectGeometry(world.root)){
    assert.ok(b.triangles>0 && b.bytes<b.fullPrecision);
    world.root.getObjectByName(b.name).traverse(({geometry:g,material:m})=>{
      if(!g?.attributes.color || m.transparent)return;
      const {position,normal,color,uv}=g.attributes;
      assert.ok(position.array instanceof Float32Array);
      if(uv)assert.ok(uv.array instanceof Float32Array);
      assert.ok(normal.normalized && normal.array instanceof Int16Array);
      assert.ok(color.normalized && color.array instanceof Uint16Array);
    });
  }
});
