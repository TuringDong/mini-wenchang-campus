import assert from 'node:assert/strict';
import test from 'node:test';
import { world, map, checkSegments } from './helpers.mjs';
import { inside } from '../packages/map-system/maps/wenchang/core/collision.js';
import { blocks } from '../packages/map-system/maps/wenchang/core/layout.js';
import { aerialCenter, aerialHeading, mapOutline, toOverview } from '../packages/map-system/maps/wenchang/core/plan.js';
import { rooms } from '../packages/map-system/maps/wenchang/interiors/visit.js';
import { createPlaces, destination } from '../packages/map-system/maps/wenchang/map/places.js';
import { projection,screenHeading } from '../packages/map-system/maps/wenchang/map/projection.js';
import { createPlanner,tourPath,lengthOf } from '../packages/map-system/maps/wenchang/map/routing.js';
import { createJourney } from '../packages/map-system/maps/wenchang/map/journey.js';

const places=createPlaces(rooms),planner=createPlanner(world);
test('地图与原场景共用建筑、导览、室内与路线数据',()=>{
  assert.equal(new Set(places.map(p=>p.id)).size,places.length);
  for(const [i,b] of blocks.entries()){
    const p=places.find(p=>p.block===b);
    assert.equal(p.name,b.name);
    assert.equal(p.ring,map.mapBuildings[i]);
    assert.ok(inside(p.ring,p.anchor.x,p.anchor.z),p.id);
  }
  for(const stop of map.route)assert.equal(places.find(p=>p.id===stop.id).stop,stop);
  for(const room of rooms)assert.ok(places.find(p=>p.id===room.stop).rooms.includes(room));
  for(const id of Object.keys(map.tours)){
    const path=tourPath(id);
    assert.equal(path[0].id,map.tours[id].start);
    assert.equal(lengthOf(path)>0,true);
  }
});

test('模拟外景调整，地图重建后识别新名称、高度、位置和新增楼体',()=>{
  const index=blocks.findIndex(b=>b.id==='hall');
  const edited=blocks.map(b=>({...b}));
  edited[index].height+=2;edited[index].name='紫光楼测试';
  const rings=map.mapBuildings.slice();
  rings[index]=rings[index].map(([x,z])=>[x+1,z-2]);
  edited.push({id:'extra',name:'新楼',height:9});
  rings.push([[0,0],[0,6],[4,6],[4,0]]);
  const updated=createPlaces(rooms,edited,rings);
  const before=places.find(p=>p.id==='hall'),after=updated.find(p=>p.id==='hall');
  assert.equal(after.name,'紫光楼测试');
  assert.equal(after.block.height,before.block.height+2);
  assert.ok(Math.abs(after.anchor.x-before.anchor.x-1)<1e-6);
  assert.ok(Math.abs(after.anchor.z-before.anchor.z+2)<1e-6);
  assert.equal(after.stop,before.stop);
  assert.ok(updated.some(p=>p.id==='extra'&&p.anchor.x===2));
});

test('平面、沙盘和小地图投影可逆，角色箭头指向移动方向',()=>{
  for(const pitch of [Math.PI/2,.76])for(const heading of [aerialHeading,0,1.5,-3]){
    const v=projection({x:aerialCenter[0],z:aerialCenter[1],w:840,h:600,scale:1.7,pitch,heading});
    for(const [x,z] of mapOutline){
      const [u,b]=v.point(x,z,18);
      const back=v.ground(u,b,18);
      assert.ok(Math.hypot(x-back.x,z-back.z)<1e-6);
      if(pitch===Math.PI/2&&heading===aerialHeading){
        const [i,j]=toOverview(x,z);
        assert.ok(Math.hypot(u-420-i*1.7,b-300-j*1.7)<1e-6);
      }
    }
    for(const yaw of [0,Math.PI/2,Math.PI,-.5]){
      const [u,b]=v.point(v.x+Math.sin(yaw),v.z+Math.cos(yaw));
      const angle=screenHeading(v,yaw);
      const len=Math.hypot(u-420,b-300);
      assert.ok(Math.hypot((u-420)/len-Math.sin(angle),(b-300)/len+Math.cos(angle))<1e-6);
    }
  }
});

test('空间索引的碰撞结果和逐个轮廓查询相同',()=>{
  for(let x=-160;x<180;x+=9.3)for(let z=-250;z<90;z+=6.8){
    const expected=[[0,0],[.32,0],[-.32,0],[0,.32],[0,-.32]].some(([a,b])=>
      world.footprints.some(ring=>inside(ring,x+a,z+b)));
    assert.equal(world.isObstructed(x,z),expected);
  }
});

test('从东门到每个地点均有路线，采样检查人体碰撞盒、校界和建筑避让',()=>{
  const start=world.defaultSpawn;
  for(const p of places){
    const target=destination(p,planner.blocked);
    const path=target&&planner.plan(start,target);
    assert.ok(path,p.id);
    assert.deepEqual(path.at(-1),target);
    if(p.stop)assert.deepEqual(target,{x:p.stop.x,z:p.stop.z});
    checkSegments(path.map(({x,z})=>[x,z]),(x,z)=>planner.blocked(x,z,.30),p.id);
  }
  assert.equal(planner.plan(start,{x:999,z:0}),null);
  assert.equal(planner.plan(start,{x:-14,z:73}),null);
});

test('允许接管、恢复及结束自动导航，到达后清理移动目标',()=>{
  const control={};
  const banner={hidden:true,querySelector:key=>key==='[data-walk]'?control:{}};
  const player={position:{...world.defaultSpawn},setMoveGoal(x,z){this.moveGoal={x,z};},
    clearMoveGoal(){this.moveGoal=null;}};
  const target=places.find(p=>p.id==='library');
  let arrived;
  const trip=createJourney(planner,player,banner,{},s=>arrived=s);
  trip.start(target,planner.plan(player.position,target.stop));
  trip.step(.02);
  assert.ok(player.moveGoal);
  trip.manual();
  assert.equal(player.moveGoal,null);
  assert.ok(trip.active);
  control.onclick();
  assert.equal(trip.automatic,true);
  trip.step(.02);
  assert.ok(player.moveGoal);
  control.onclick();
  assert.equal(trip.automatic,false);
  assert.equal(player.moveGoal,null);
  for(let i=0;i<100&&trip.active;i++){
    player.position=trip.remaining()[1];
    trip.step(.02);
  }
  assert.equal(trip.active,null);
  assert.equal(arrived,undefined);
  player.position={...world.defaultSpawn};
  trip.start(target,planner.plan(player.position,target.stop));
  for(let i=0;i<100&&trip.active;i++){
    trip.step(.02);
    if(player.moveGoal)player.position=player.moveGoal;
  }
  assert.equal(arrived,target.stop);
  assert.ok(banner.hidden);
  assert.equal(player.moveGoal,null);
});
