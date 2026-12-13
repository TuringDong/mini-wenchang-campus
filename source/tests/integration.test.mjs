import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world, html, checkSegments } from './helpers.mjs';
import { museumPoint } from '../packages/map-system/maps/wenchang/core/museum-plan.js';

test('地图可装配，台阶高差与校区边界生效', () => {
  assert.ok(world.root.children.length > 0);
  assert.ok(world.colliders.length > 0);
  assert.equal(world.getGroundY(0, 47), 0);
  assert.equal(world.getGroundY(0, 42), 0.72);
  assert.equal(world.getGroundY(0, 37), 1.44);
  assert.ok(world.isBlocked(world.bounds.maxX + 1, 0));
  assert.ok(world.isObstructed(-14, 73), '门房');
  assert.ok(!world.isBlocked(world.defaultSpawn.x, world.defaultSpawn.z));
});

test('北门朝向、下沉广场高差和明月亭入口与实景位置一致', () => {
  const north=map.toLocal([-65,77]);
  assert.ok(Math.hypot(...museumPoint(0,8).map((v,i)=>v-north[i]))<.01);
  const height=(u,v)=>world.getGroundY(...map.toLocal([u,v]));
  assert.ok(Math.abs(height(-2,26)-.48)<1e-6);
  assert.ok(height(-2,20)>height(-2,26));
  assert.ok(height(-2,39)>height(-2,26)&&height(-2,39)<height(-2,41));
  for(const u of [-4.03,-2,.03])assert.ok(world.isObstructed(...map.toLocal([u,17.54])));
  checkSegments([[-128,-12.7],[-128,-16.05]].map(map.toLocal),world.isBlocked,'明月亭台阶');
  assert.ok(world.isObstructed(...map.toLocal([-128,-17])));
  assert.ok(height(-128,-16)>height(-128,-14.4)&&height(-128,-14.4)>height(-128,-13));
  assert.match(html,/id="south-view"/);
});
