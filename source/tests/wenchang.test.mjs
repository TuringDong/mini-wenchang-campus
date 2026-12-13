import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Group, Matrix4, Vector3 } from '../vendor/three/build/three.module.js';

const dir = new URL('../packages/map-system/maps/wenchang/', import.meta.url);
const read = file => readFile(new URL(file, dir), 'utf8');
const manifest = JSON.parse(await read('manifest.json'));
const map = await import(new URL(manifest.entry, dir));
const world = map[manifest.exportName]();
const html = await read('play.html');
const { blocks, courtBanks } = await import(new URL('layout.js',dir));
const { mapPaths, toOverview } = await import(new URL('plan.js',dir));
const { museumPoint } = await import(new URL('museum-entrance.js',dir));
const { buildWildlife } = await import(new URL('wildlife.js',dir));
const { rooms,createVisit } = await import(new URL('interiors/visit.js',dir));
const { editableFinishes,applyFinish } = await import(new URL('interiors/finish-controls.js',dir));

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

test('树干、镂空叶片与树荫分批绘制，树干有碰撞且让开中轴和门洞', () => {
  const branches = world.root.getObjectByName('文昌·树干与分枝');
  const foliage = world.root.getObjectByName('文昌·镂空枝叶');
  const shade = world.root.getObjectByName('文昌·树荫');
  for (const mesh of [branches, foliage, shade]) {
    assert.ok(mesh?.isMesh && mesh.geometry.index.count > 0);
    const {position, uv} = mesh.geometry.attributes;
    assert.equal(position.count, uv.count);
    assert.ok(position.array.every(Number.isFinite), mesh.name);
    assert.ok(mesh.geometry.index.array.every(i => i < position.count), mesh.name);
  }
  assert.ok(foliage.material.alphaTest > 0 && foliage.material.depthWrite);
  assert.equal(foliage.receiveShadow, false);
  assert.equal(shade.material.depthWrite, false);
  for (const x of [-14.65, 14.65]) {
    assert.ok(world.isObstructed(x, x<0 ? 13 : 14.2), '花坛内的树干');
  }
  checkSegments([[0, 36], [0, -4]], world.isBlocked, '入口中轴');

  checkSegments([museumPoint(0, 8), museumPoint(0, -9)], world.isBlocked, '爨园门洞');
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

function animalPositions(root, name = '文昌·动物投影') {
  const mesh = root.getObjectByName(name);
  assert.ok(mesh?.isInstancedMesh);
  const matrix = new Matrix4();
  return Array.from({length:mesh.count}, (_,i) => {
    mesh.getMatrixAt(i,matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  });
}

test('动物合批绘制，飞鸟持续移动，两只松鼠沿树枝活动，两只猫留在花坛', () => {
  const fur = '文昌·飞鸟、松鼠和猫';
  const initial = animalPositions(world.root,fur);
  const airborne = initial.findIndex(p=>p.y>world.getGroundY(p.x,p.z)+2);
  assert.ok(airborne>=0);
  const ground = animalPositions(world.root);
  assert.equal(ground.length,4);
  // Each bird has one beak, each squirrel two ears and each cat four ear parts.
  assert.equal(animalPositions(world.root,'文昌·耳尖与鸟喙').length,14);
  const ranges = ground.map(()=>0);
  const bodies=world.root.getObjectByName(fur);
  const pose=new Matrix4();

  for (let frame=1; frame<=240; frame++) {
    world.update(.125,frame*.125);
    const positions=animalPositions(world.root);
    positions.forEach((p,i)=>{
      ranges[i]=Math.max(ranges[i],p.distanceTo(ground[i]));
      assert.ok(!world.isBlocked(p.x,p.z,.4), '动物路径 '+[p.x,p.z]);
      if(i<2){
        const t=(13.98-Math.abs(p.x))/1.95;
        assert.ok(t>=-.001 && t<=1.001);
        assert.ok(Math.abs(p.y-(3.921+.163*t))<.002);
        assert.ok(Math.abs(p.z-((i===0?13.18:24.88)+.7*t))<.002);
      }else{
        assert.ok(Math.abs(p.y-1.722)<.002);
        assert.ok(Math.abs(Math.abs(p.x)-14.2)<2.4 && Math.abs(p.z-(p.x<0?27:1))<3.2);
      }
    });
    // The Y row projects each unit sphere onto the vertical axis. Check even
    // small moving parts, such as a squirrel's acorn at the bottom of a leap.
    for (let i=0; i<bodies.count; i++) {
      bodies.getMatrixAt(i,pose);
      const e=pose.elements, x=e[12], z=e[14];
      const bottom=e[13]-Math.hypot(e[1],e[5],e[9]);
      const surface=.27;
      assert.ok(bottom>=world.getGroundY(x,z)+surface-.004, '动物部件落入地面 '+i);
    }
    if (frame===8) {
      const now=animalPositions(world.root,fur);
      assert.ok(now[airborne].distanceTo(initial[airborne])>2);
    }
  }
  assert.ok(ranges[0]>1.9 && ranges[1]>1.9 && ranges[2]===0 && ranges[3]>3);
  assert.ok(bodies.instanceMatrix.array.every(Number.isFinite));
});

test('走近时松鼠退回树干，猫停下，走远后继续散步', () => {
  const root=new Group();
  const branch=[new Vector3(-14,3.9,13),new Vector3(-12,4.1,13)];
  const update=buildWildlife(root,[branch]);
  for(let i=0;i<44;i++)update(.1,i*.1);
  const [tip]=animalPositions(root);
  assert.ok(tip.x>-12.1);
  for(let i=0;i<6;i++)update(.1,4.4+i*.1,tip);
  assert.ok(animalPositions(root)[0].x<-13.9);
  const cat=animalPositions(root)[2];
  for(let i=0;i<10;i++)update(.1,5+i*.1,cat);
  assert.ok(animalPositions(root)[2].equals(cat));
  for(let i=0;i<40;i++)update(.1,6+i*.1,tip);
  assert.ok(animalPositions(root)[2].distanceTo(cat)>.8);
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

test('室内入口有资料链接，观察位置均可通行',()=>{
  assert.deepEqual([...html.matchAll(/data-room="([^"]+)"/g)].map(m=>m[1]),rooms.map(r=>r.id));
  for(const entry of rooms){
    assert.ok(world.teleports[entry.stop]);
    assert.match(entry.source,/^https:\/\//);
    const room=entry.create();
    for(const {x,z,name} of room.views)assert.ok(!room.blocked(x,z),entry.name+name);
    assert.ok(room.blocked(room.width/2,0));
    assert.ok(room.scene.children.some(m=>m.isInstancedMesh&&m.count>50));
    assert.ok(room.views.every(v=>Number.isFinite(v.yaw+v.pitch)),entry.name);
    room.dispose();
  }
});

test('普通教室、食堂与宿舍的通道和功能区可以步行到达',()=>{
  const load=id=>rooms.find(r=>r.id===id).create();
  function aisle(room,x,start,end){
    for(let z=start;z<end;z+=.04)assert.ok(!room.blocked(x,z),'过道被挡 '+[x,z]);
  }
  for(const id of ['rixin','ziguang']){
    const room=load(id);
    for(const x of [-1.99,0,1.99])aisle(room,x,-3.28,4.55);
    aisle(room,1.3,-4.3,-3.28);
    const cameras=room.scene.children.filter(m=>m.name==='壁挂监控');
    assert.equal(cameras.filter(m=>m.position.z<0&&m.position.y>2.4).length,3);
    assert.equal(cameras.filter(m=>m.position.z>0&&m.position.y>2.4).length,1);
    for(const z of [-3.91,3.91]){
      assert.ok(room.blocked(3.65,z)&&!room.blocked(3.4,z));
    }
    assert.ok(room.blocked(-.52,-4)&&room.blocked(.65,-2.41));
    room.dispose();
  }
  const dining=load('dining');
  aisle(dining,0,-5.91,10.5);
  aisle(dining,6.3,-5.91,9);
  assert.ok(dining.blocked(8,10)&&dining.blocked(0,-7));
  dining.update(0);
  const tray=dining.scene.children.find(m=>m.isMesh&&m.children.length);
  const start=tray.position.x;
  dining.update(1);
  assert.ok(tray.position.x>start);
  assert.ok(dining.blocked(1.63,-1.4));
  dining.dispose();
  const dryer=load('dryer');
  assert.equal(dryer.scene.children.find(m=>m.material?.name==='mirror').count,2);
  for(const x of [-1.07,1.07]){
    aisle(dryer,x,-4,1.94);
    assert.ok(dryer.blocked(2.4,3.34));
  }
  dryer.dispose();
});

test('室内各材质独立调节，复用纹理可还原，退出时只释放一次',()=>{
  const room=rooms.find(r=>r.id==='lecture').create();
  const groups=editableFinishes(room.scene);
  const cloth=groups.get('upholstery'), wood=groups.get('walnut');
  const desk=wood.items[0].m, seat=cloth.items[0].m, wall=groups.get('oak').items[0].m;
  assert.ok(seat.roughness>wall.roughness&&wall.roughness>desk.roughness);
  assert.notEqual(seat.map,desk.map);
  assert.ok(desk.map&&desk.bumpMap&&desk.roughnessMap);
  assert.equal(desk.map,wall.map);
  assert.ok(groups.get('steel').items[0].m.metalness>.6);
  const before=[desk.roughness,desk.bumpScale,desk.color.r];
  const update={...wood.defaults,brightness:75,relief:180,roughness:61};
  applyFinish(wood,update);
  applyFinish(wood,update);
  assert.deepEqual([desk.roughness,desk.color.r],[.61,before[2]*.75]);
  assert.ok(desk.bumpScale>before[1]);
  assert.equal(seat.roughness,cloth.defaults.roughness/100);
  assert.equal(wall.roughness,groups.get('oak').defaults.roughness/100);
  applyFinish(wood,wood.defaults);
  assert.deepEqual([desk.roughness,desk.bumpScale,desk.color.r],before);
  let disposals=0;
  desk.map.addEventListener('dispose',()=>disposals++);
  desk.bumpMap.addEventListener('dispose',()=>disposals++);
  room.dispose();
  assert.equal(disposals,2);
});

test('室内无浮点渲染目标时仍可使用静态阴影与独立的展柜玻璃',()=>{
  const depths=new Set();
  for(const entry of rooms){
    const room=entry.create();
    room.prepare({extensions:{has:()=>false}},true);
    const key=room.scene.children.find(m=>m.isDirectionalLight);
    assert.ok(key.castShadow&&key.shadow.needsUpdate&&!key.shadow.autoUpdate);
    const casters=room.scene.children.filter(m=>m.isMesh&&m.castShadow);
    const depth=casters[0].customDepthMaterial;
    assert.ok(depth?.isMeshDepthMaterial&&!depths.has(depth));
    assert.ok(casters.every(m=>m.customDepthMaterial===depth));
    depths.add(depth);
    let disposed=0;
    depth.addEventListener('dispose',()=>disposed++);
    assert.equal(room.scene.environment,null);
    const groups=editableFinishes(room.scene);
    for(const {label} of groups.values())assert.ok(label);
    if(entry.stop==='heritage'){
      const glass=groups.get('glass').items[0].m;
      assert.ok(glass.transparent&&!glass.depthWrite&&glass.roughness>=.55);
      assert.ok(groups.get('basalt').items[0].m.roughness>glass.roughness);
      assert.ok(groups.get('brass').items[0].m.metalness>glass.metalness);
      assert.ok(room.scene.children.some(m=>m.castShadow&&m.receiveShadow));
    }
    room.dispose();
    assert.equal(disposed,1);
  }
});

test('北侧阶梯教室左右过道、台阶高度、桌椅碰撞与上台路径',()=>{
  const room=rooms.find(r=>r.id==='lecture').create();
  for(const x of [-2.2,2.2]){
    checkSegments([[x,6.69],[x,-6.76],[0,-6.76]],room.blocked,'aisle');
    assert.ok(room.ground(x,6.69)>room.ground(x,-4));
    assert.ok(room.ground(x,-6.76)>room.ground(x,-4));
  }
  assert.ok(room.blocked(0,0));
  const visit=createVisit(room);
  const walk=new Set(['KeyW']);
  for(let i=0;i<360;i++)visit.step(1/60,walk,[0,0,0,false],1.6);
  assert.ok(visit.camera.position.z < -6.2);
  assert.ok(!room.blocked(visit.camera.position.x,visit.camera.position.z));
  room.dispose();
});

test('两碑分置，实体尺寸及爨宝子碑半圆首与市政府资料相符',()=>{
  for(const [id,name,w,h,d] of [['cuan','爨宝子碑',.68,1.83,.21],['alliance','段氏与三十七部会盟碑',.58,1.25,.61]]){
    const room=rooms.find(r=>r.id===id).create();
    const geometry=room.scene.getObjectByName(name).geometry;
    geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    for(const [actual,expected] of [[max.x-min.x,w],[max.y-min.y,h],[max.z-min.z,d]])
      assert.ok(Math.abs(actual-expected)<.00001,name);
    const points=geometry.attributes.position;
    for(let i=0;i<points.count;i++){
      if(points.getY(i)>h-.001)
        assert.ok(Math.abs(Math.abs(points.getX(i))-(id==='cuan'?0:w/2))<.001);
    }
    assert.ok(room.blocked(0,0));
    checkSegments([[0,3],[0,2.5],[1.3,2.5],[1.3,-1.4],[-1.3,-1.4],[-1.3,2.5],[0,2.5]],room.blocked,name);
    room.dispose();
  }
});
