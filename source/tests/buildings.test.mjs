import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world, checkSegments } from './helpers.mjs';
import { blocks, courtBanks, paths, rixinWalkway, walkwayWidths } from '../packages/map-system/maps/wenchang/core/layout.js';
import { mapPaths, toOverview } from '../packages/map-system/maps/wenchang/core/plan.js';

test('新增建筑有碰撞，空中连廊下可以步行', () => {
  for (const p of [[-146,-15],[130,137],[47,65]]) {
    assert.ok(world.isObstructed(...map.toLocal(p)), String(p));
  }
  assert.ok(!world.isBlocked(...map.toLocal([43,50])));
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
  assert.deepEqual(courtBanks.map(b=>b.count),[6,4,3,2,2]);
});

test('跑道和球场边线位于可通行区域，校园道路与建筑留有净距', () => {
  for (const ring of map.mapPitches) {
    checkSegments([...ring,ring[0]],(x,z)=>world.isBlocked(x,z,.1),'pitch');
  }
  for(const [index, path] of mapPaths.entries()){
    const sourcePath = paths[index];
    const { pavement, total } = walkwayWidths(sourcePath);
    checkSegments(path,(x,z)=>world.isObstructed(x,z,pavement/2),'walkway');
    if(sourcePath === rixinWalkway) {
      // Include the shoulders and sample toward the angled fence.
      checkSegments(path, (x,z) => {
        for(let i=0;i<16;i++){
          const angle=i*Math.PI/8;
          if(world.isBlocked(x+Math.cos(angle)*total/2,z+Math.sin(angle)*total/2,0)) return true;
        }
        return false;
      }, 'Rixin walkway shoulder');
    }
  }
});

test('核对表中的篮排球顺序、逸夫楼设施、住宅和商铺', () => {
  assert.deepEqual(courtBanks.map(b=>b.orange),[[3],[1,2,3],[],[],[0,1]]);
  assert.equal(blocks.find(b=>b.id==='west-wing').name,'逸夫楼');
  for(const p of [[91,116],[2.4,72],[-64,-90],[197,90]]){
    assert.ok(world.isObstructed(...map.toLocal(p)),String(p));
  }
});

test('田径场两小门、两角大门与艺术楼敞开段均可通行，北墙和球场围网阻挡穿越', () => {
  for(const segment of [
    [[-63,-37],[-54,-37]],[[-61,-2],[-54,-2]],
    [[-66,27],[-57,29]],[[-109,24],[-120,25]],[[-119,-54],[-127,-54]]
  ]) checkSegments(segment.map(map.toLocal),world.isBlocked,'场门');
  for(const p of [[-91,-79],[57,-29.2],[48,-59.3]]){
    assert.ok(world.isObstructed(...map.toLocal(p),.55),String(p));
  }
});

test('两座校门的门洞保持畅通，收拢门体和南门外柱阻挡穿行', () => {
  for(const x of [-1,0,1]){
    checkSegments([[x,79],[x,68]],(u,v)=>world.isBlocked(u,v),'东门');
    checkSegments([136,130].map(v=>map.toLocal([-116+x,v])),
      (u,v)=>world.isBlocked(u,v),'南门');
  }
  for(const point of [[-7.6,73],[6.99,73],map.toLocal([-105.06,133.6]),
    map.toLocal([-106.53,133.56])]){
    assert.ok(world.isObstructed(...point,.05),String(point));
  }
});
