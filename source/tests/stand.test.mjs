import assert from 'node:assert/strict';
import test from 'node:test';
import { map, world } from './helpers.mjs';
import { high } from '../packages/map-system/maps/wenchang/core/plan.js';
import { standSite } from '../packages/map-system/maps/wenchang/core/stand-plan.js';

const point=(x,d)=>map.toLocal(standSite(x,d));

test('主席台两侧可从跑道上台，绕过转角走到话筒前',()=>{
  for(const side of [-1,1]){
    function walk(a,d,height){
      const [x,z]=point(a*side,d);
      const where=JSON.stringify([a*side,d]);
      assert.ok(!world.isBlocked(x,z),where);
      assert.ok(!world.colliders.some(c=>x+.32>c.minX&&x-.32<c.maxX&&z+.32>c.minZ&&z-.32<c.maxZ),where);
      assert.ok(Math.abs(world.getGroundY(x,z)-high-height)<1e-5,where);
    }
    for(let i=0;i<18;i++)walk(13.2,3.84-.32*i,.16*(i+1));
    // Approach via the two field gates, then cross the apron to the steps.
    const gate=side===1?172:178;
    for(let i=130;i>=50;i--)walk(gate/10,i/10,0);
    for(let i=gate;i>=132;i--)walk(i/10,5,0);
    for(let i=50;i>=41;i--)walk(13.2,i/10,0);
    for(let i=-28;i<-17;i++)walk(13.2,i/10,2.88);
    for(let i=120;i<=132;i++)walk(i/10,-2.8,2.88);
    for(let i=-28;i<=30;i++)walk(12,i/10,2.88);
    for(let i=0;i<=120;i++)walk(i/10,3,2.88);
  }
  for(const p of [[0,3.94],[0,1.6],[12.55,1],[-13.9,1],[-1,2.23]])assert.ok(world.isBlocked(...point(...p)));
});

test('主席台朝向操场，落点与模型使用同一坐标系',()=>{
  const models=world.root.children.filter(o=>o.name==='主席台');
  assert.equal(models.length,1);
  const model=models[0];
  const p=model.localToWorld(model.position.clone().set(0,0,16));
  const stop=world.teleports.stand;
  assert.ok(Math.hypot(p.x-stop.x,p.z-stop.z)<.001);
  assert.ok(!world.isBlocked(p.x,p.z));
});

test('主席台背墙阻挡角色，后方道路保持开放',()=>{
  assert.ok(world.isBlocked(...point(0,-4.45)));
  assert.ok(!world.isBlocked(...point(0,-5.3)));
});
