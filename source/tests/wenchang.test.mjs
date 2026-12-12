import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const dir = new URL('../packages/map-system/maps/wenchang/', import.meta.url);
const read = file => readFile(new URL(file, dir), 'utf8');
const manifest = JSON.parse(await read('manifest.json'));
const map = await import(new URL(manifest.entry, dir));
const world = map[manifest.exportName]();
const html = await read('play.html');
const { blocks, courtBanks } = await import(new URL('layout.js',dir));
const { mapPaths, toOverview } = await import(new URL('plan.js',dir));

function checkSegments(points, blocked, label) {
  for (let i=1; i<points.length; i++) {
    const [x,z]=points[i-1], [u,v]=points[i];
    const samples=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*2));
    for(let j=0;j<=samples;j++){
      const a=x+(u-x)*j/samples, b=z+(v-z)*j/samples;
      assert.ok(!blocked(a,b), label+' at '+[a.toFixed(1),b.toFixed(1)]);
    }
  }
}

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

test('新增建筑有碰撞，空中连廊下可以步行', () => {
  for (const p of [[-146,-15],[130,137],[47,65]]) {
    assert.ok(world.isObstructed(...map.toLocal(p)), String(p));
  }
  assert.ok(!world.isBlocked(...map.toLocal([43,50])));
});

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

test('航拍方向与图书馆、田径场和两侧球场的相对位置一致', () => {
  const center = ring => ring.map(p=>toOverview(...p)).reduce(([x,z],[a,b])=>
    [x+a/ring.length,z+b/ring.length],[0,0]);
  const building = id => center(map.mapBuildings[blocks.findIndex(b=>b.id===id)]);
  const [field,west,east,front] = map.mapPitches.map(center);
  const library=building('library'), hall=building('hall');
  assert.ok(library[0]<field[0] && library[1]<building('arc')[1]);
  assert.ok(field[1]<hall[1] && west[0]<hall[0] && hall[0]<east[0]);
  assert.ok(front[1]>building('center')[1]);
  assert.equal(map.tours.library.end,'library');
  assert.deepEqual(courtBanks.map(b=>b.count),[6,3,3]);
});

test('跑道和球场边线位于可通行区域，校园道路与建筑留有净距', () => {
  for (const ring of map.mapPitches) {
    checkSegments([...ring,ring[0]],(x,z)=>world.isBlocked(x,z,.1),'pitch');
  }
  for(const path of mapPaths){
    checkSegments(path,(x,z)=>world.isObstructed(x,z,2.45),'walkway');
  }
});
