import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const dir = new URL('../packages/map-system/maps/wenchang/', import.meta.url);
const read = file => readFile(new URL(file, dir), 'utf8');
const manifest = JSON.parse(await read('manifest.json'));
const map = await import(new URL(manifest.entry, dir));
const world = map[manifest.exportName]();
const html = await read('play.html');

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

test('地标按钮与传送点一一对应，落点可通行', () => {
  const ids = map.route.map(p => p.id);
  assert.ok(ids.length >= 7);
  assert.deepEqual([...html.matchAll(/data-stop="([^"]+)"/g)].map(m => m[1]).sort(), ids.sort());
  assert.deepEqual(Object.keys(world.teleports).sort(), ids);
  for (const { id, x, z } of map.route) {
    assert.ok(!world.isBlocked(x, z), id);
    assert.ok(Number.isFinite(world.getGroundY(x, z)), id);
  }
});

test('导览选项、起终点与路径点有效', () => {
  const options = [...html.matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
  assert.ok(options.length >= 4);
  assert.deepEqual(options.sort(), Object.keys(map.tours).sort());
  for (const [id, tour] of Object.entries(map.tours)) {
    assert.ok(world.teleports[tour.start], id);
    const end = world.teleports[tour.end];
    assert.ok(end && tour.points.length, id);
    assert.deepEqual(tour.points.at(-1), [end.x, end.z], id);
    for (const [x,z] of tour.points) assert.ok(!world.isBlocked(x,z), id + ' at ' + [x,z]);
  }
});
