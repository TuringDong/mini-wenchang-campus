import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world, checkSegments } from './helpers.mjs';
import { blocks, courtBanks, paths, rixinWalkway, walkwayWidths, northHouseSite, track } from '../packages/map-system/maps/wenchang/core/layout.js';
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

test('食堂弧顶两端低于屋脊，入口前可通行且玻璃有碰撞',()=>{
  const halls=world.root.children.filter(o=>o.name==='食堂');
  assert.equal(halls.length,1);
  const positions=halls[0].getObjectByName('食堂·主体').geometry.attributes.position;
  function heightAt(x){
    let top=-Infinity;
    for(let i=0;i<positions.count;i++){
      if(Math.abs(positions.getX(i)-x)<.05)top=Math.max(top,positions.getY(i));
    }
    return top;
  }
  const crest=heightAt(-6);
  for(const x of [-26,14]){
    const eave=heightAt(x);
    assert.ok(eave>20 && crest-eave>2,JSON.stringify({x,eave,crest}));
  }
  for(const p of [[21,-55],[19,-52],[17.8,-50]])assert.ok(!world.isBlocked(...map.toLocal(p)),String(p));
  assert.ok(world.isBlocked(...map.toLocal([16.65,-50])));
});

test('日新楼中段增加一层，两翼保持原高度',()=>{
  const mesh=world.root.getObjectByName('日新楼·外廊与架空层');
  const vertices=mesh.geometry.attributes.position;
  const tops=[0,0,0];
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i);
    const zone=x<24?0:x>71?2:1;
    tops[zone]=Math.max(tops[zone],vertices.getY(i));
  }
  assert.ok(tops[1]>25 && tops[1]<27,String(tops));
  for(const i of [0,2])assert.ok(tops[i]>18 && tops[i]<20,String(tops));
});

test('外墙使用建筑材质，透明梯井与地面单独渲染',()=>{
  for(const name of ['日新楼·外廊与架空层','食堂·主体','艺术楼·主体与柱廊']){
    const m=world.root.getObjectByName(name).material;
    assert.equal(m.customProgramCacheKey(),'wenchang-exterior-v2');
    assert.ok(m.map.generateMipmaps);
  }
  assert.equal(world.root.getObjectByName('主席台·主体').material.defines.STAND_REAR,1);
  assert.equal(world.root.getObjectByName('食堂·主体').material.defines?.STAND_REAR,undefined);
  const stair=world.root.getObjectByName('日新楼·梯井玻璃').material;
  assert.notEqual(stair.customProgramCacheKey(),'wenchang-exterior-v2');
  assert.ok(world.root.children.some(o=>o.name==='文昌校区·材质' && o.material.customProgramCacheKey()!=='wenchang-exterior-v2'));
});

test('操场北侧老楼位于跑道和宿舍之间，门前与楼后可通行',()=>{
  const house=blocks.find(b=>b.id==='residence');
  const dorm=blocks.find(b=>b.id==='east-wing');
  const mesh=world.root.getObjectByName(house.name);
  assert.ok(mesh.getObjectByName(house.name+'·主体'));
  const [x,z]=map.toLocal(northHouseSite(0,0));
  assert.ok(Math.hypot(mesh.position.x-x,mesh.position.z-z)<.001);
  assert.ok(world.isObstructed(x,z));
  const trackNorth=Math.min(...track.map(p=>p[1]));
  const dormSouth=Math.max(...dorm.ring.filter(([u])=>u< -60).map(p=>p[1]));
  assert.ok(house.ring.every(([,v])=>v<trackNorth && v>dormSouth));
  for(const u of [-10,-4,0,10]){
    for(const depth of [-7.5,8.5])assert.ok(!world.isBlocked(...map.toLocal(northHouseSite(u,depth))));
  }
});

test('建筑细杆随屏幕像素分级，近景恢复完整索引且临界距离不来回跳变',()=>{
  world.root.updateMatrixWorld(true);
  for(const name of ['日新楼·外廊与架空层','艺术楼·主体与柱廊','主席台·主体']){
    const mesh=world.root.getObjectByName(name);
    const g=mesh.geometry;
    const full=g.index.count;
    const initial=g.index.array.slice();
    const camera={projectionMatrix:{elements:[0,0,0,0,0,2]}};
    const draw=scale=>{
      mesh.onBeforeRender({getDrawingBufferSize:()=>({y:scale})},null,camera);
      return g.drawRange.count;
    };
    assert.equal(draw(40),full);
    const mid=draw(15);
    assert.ok(mid<full);
    assert.equal(draw(21),mid);
    const far=draw(6);
    assert.ok(far>full*.5 && far<mid);
    assert.equal(draw(11),far);
    assert.equal(draw(15),mid);
    assert.equal(draw(40),full);
    assert.deepEqual(g.index.array,initial);
    assert.ok(initial.every(i=>i<g.attributes.position.count));
  }
});

test('艺术楼入口遮蔽不会导致背墙或玻璃颜色为负',()=>{
  for(const mesh of world.root.getObjectByName('艺术楼').children){
    assert.ok(mesh.geometry.attributes.color.array.every(c=>Number.isFinite(c)&&c>=0));
  }
});

test('挑檐只遮蔽下方近处立面，保留屋面和背向外墙的亮度',async()=>{
  const {shadeOverhangs}=await import('../packages/map-system/maps/wenchang/buildings/overhang.js');
  const {BufferGeometry,Float32BufferAttribute}=await import('../vendor/three/build/three.module.js');
  const g=new BufferGeometry();
  // Horizontal canopy, then two opposing vertical faces along its back edge.
  const points=[0,3,0, 0,3,2, 3,3,0, 1,2.9,0, 1,0,0, 2,2.9,0,
    1,2.9,0, 2,2.9,0, 1,0,0];
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('color',new Float32BufferAttribute(points.map(()=>1),3));
  g.computeVertexNormals();
  shadeOverhangs(g);
  const c=g.attributes.color;
  assert.ok(c.getX(3)<.8 && c.getX(3)>.68);
  for(const i of [0,1,2,4,6,7,8])assert.equal(c.getX(i),1);
});
