import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world } from './helpers.mjs';
import { high } from '../packages/map-system/maps/wenchang/core/plan.js';
import { artSite } from '../packages/map-system/maps/wenchang/core/art-plan.js';

const point=(x,d)=>map.toLocal(artSite(x,d));

test('艺术楼从跑道穿过七级台阶到柱廊，门厅后墙及立柱阻挡通行',()=>{
  for(let i=190;i>=-19;i--){
    const [x,z]=point(0,i/10);
    assert.ok(!world.isBlocked(x,z),String(i));
    assert.ok(!world.colliders.some(c=>x+.32>c.minX&&x-.32<c.maxX&&z+.32>c.minZ&&z-.32<c.maxZ),String(i));
  }
  for(let i=0;i<7;i++){
    const h=world.getGroundY(...point(0,4.375-i*.35));
    assert.ok(Math.abs(h-high-.15*(i+1))<1e-5);
  }
  assert.ok(Math.abs(world.getGroundY(...point(0,0))-high-1.05)<1e-5);
  for(const [x,d] of [[-2.35,1.35],[2.35,1.35],[0,-4],[6.25,2.58]]){
    assert.ok(world.isBlocked(...point(x,d)));
  }
});

test('艺术楼网格与地标共用朝向，校区内只装配一次',()=>{
  const buildings=world.root.children.filter(o=>o.name==='艺术楼');
  assert.equal(buildings.length,1);
  const building=buildings[0];
  assert.equal(building.children.length,2);
  building.updateMatrixWorld();
  const target=building.localToWorld(building.position.clone().set(0,0,19));
  const stop=world.teleports.art;
  assert.ok(Math.hypot(target.x-stop.x,target.z-stop.z)<.001);
  for(const mesh of building.children){
    mesh.geometry.computeBoundingBox();
    assert.ok(mesh.geometry.boundingBox.max.y>15);
  }
});
