import assert from 'node:assert/strict';
import test from 'node:test';
import { world, checkSegments } from './helpers.mjs';
import { Group, Matrix4, Vector3 } from '../vendor/three/build/three.module.js';
import { museumPoint } from '../packages/map-system/maps/wenchang/core/museum-plan.js';
import { buildWildlife } from '../packages/map-system/maps/wenchang/environment/wildlife.js';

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
