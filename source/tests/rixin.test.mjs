import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world } from './helpers.mjs';

function point(x,y){
  const front=4*x/94;
  const inner=16+Math.min(1,Math.max(0,(x-35)/25));
  return map.toLocal([x-150,68-(y>14 ? inner+y-14 : front+(inner-front)*y/14)]);
}

function walk(u,v){
  const [x,z]=point(u,v);
  const r=.32;
  assert.ok(!world.isBlocked(x,z,r), 'footprint '+[u,v]);
  assert.ok(!world.colliders.some(c=>x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ),
    'player collider '+[u,v]);
  return world.getGroundY(x,z);
}

test('日新楼架空厅南北贯通，东西两侧各四级到一楼',()=>{
  for(let i=-10;i<=90;i++)walk(35.3,i/5);
  const grade=walk(35.3,4.15);
  for(const [start,direction] of [[26.32,-1],[44.68,1]]){
    for(let i=0;i<5;i++){
      const height=walk(start+direction*(i-.5)*.36,4.15);
      assert.ok(Math.abs(height-grade-i*.135)<1e-6);
    }
    for(let i=0;i<=60;i++)walk(start+direction*i*.1,4.15);
    assert.ok(map.groundHeight(...point(start+direction*6,4.15))>grade+.53);
    assert.ok(world.isBlocked(...point(start+direction*8,4.15)));
  }
});

test('日新楼西梯井直通短翼，柱脚、梯井与公告栏不可穿过',()=>{
  for(let i=0;i<=64;i++)walk(13.6+i*.2,14.85);
  for(const pos of [[27.06,7.8],[30,16],[63,16],[9,42],[24,15.92]]){
    assert.ok(world.isBlocked(...point(...pos)),String(pos));
  }
  const glass=world.root.getObjectByName('日新楼·梯井玻璃');
  assert.ok(glass.material.transparent&&glass.material.opacity<.5);
  assert.ok(glass.geometry.index.count>0);
});
