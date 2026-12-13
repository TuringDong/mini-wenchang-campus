import assert from 'node:assert/strict';
import test from 'node:test';
import { world, html, checkSegments } from './helpers.mjs';
import { rooms, createVisit, editableFinishes, applyFinish } from '../packages/map-system/maps/wenchang/interiors/index.js';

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
