import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world, html, checkSegments } from './helpers.mjs';
import { createTour } from '../packages/map-system/maps/wenchang/gameplay/navigation.js';

test('地标按钮与传送点一一对应，落点可通行', () => {
  const ids = map.route.map(p => p.id);
  assert.ok(ids.length >= 9);
  assert.deepEqual([...html.matchAll(/data-stop="([^"]+)"/g)].map(m => m[1]).sort(), ids.sort());
  assert.deepEqual(Object.keys(world.teleports).sort(), ids);
  for (const { id, name, x, z } of map.route) {
    assert.match(html, new RegExp(`data-stop="${id}"[^>]*>${name}</button>`));
    assert.ok(!world.isBlocked(x, z), id);
    assert.ok(Number.isFinite(world.getGroundY(x, z)), id);
  }
});

test('导览选项、起终点与路径点有效', () => {
  const options = [...html.matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
  assert.ok(options.length >= 6);
  assert.deepEqual(options.sort(), Object.keys(map.tours).sort());
  for (const [id, tour] of Object.entries(map.tours)) {
    assert.ok(world.teleports[tour.start], id);
    const end = world.teleports[tour.end];
    assert.ok(end && tour.points.length, id);
    assert.deepEqual(tour.points.at(-1), [end.x, end.z], id);
    const {x,z}=world.teleports[tour.start];
    checkSegments([[x,z],...tour.points], world.isBlocked, id);
  }
});

test('自动导览逐段前进，到站调整镜头，暂停清除目标', () => {
  const player = {
    setMoveGoal(x,z) { this.goal={x,z}; },
    clearMoveGoal() { this.goal=null; }
  };
  let start, end;
  const tourSelect = { value:'entry' };
  const tour = createTour({
    player, tourSelect, tourButton:{ setAttribute() {} }, status:{},
    jumpTo(id) { start=id; }, faceStop(stop) { end=stop.id; }
  });
  for (const [id, path] of Object.entries(map.tours)) {
    tourSelect.value=id;
    tour.toggleTour();
    assert.equal(start,path.start);
    for (const [x,z] of path.points) {
      assert.deepEqual(player.goal,{x,z});
      player.position=player.goal;
      tour.updateTour();
    }
    assert.equal(end,path.end);
    assert.equal(tour.isGuiding(),false);
    assert.equal(player.goal,null);
    tour.toggleTour();
    tour.toggleTour();
    assert.equal(player.goal,null);
  }
});
