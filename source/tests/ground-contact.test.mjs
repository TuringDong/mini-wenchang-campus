import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.js';
import {disposeCampusSubtree} from '../packages/map-system/src/campus-switcher.js';
import {applyContactShadows,contactMask} from '../packages/map-system/maps/wenchang/terrain/contact-shadows.js';
import {decode,wordCount} from '../packages/map-system/maps/wenchang/buildings/facade.js';
import {world} from './helpers.mjs';

const walls=[[[0,0],[2,0],[2,4],[0,4]],[[6,0],[8,0],[8,4],[6,4]]];

test('接地阴影从墙根向外衰减，通道留白，重合边不叠黑',()=>{
  const {data,width,height,uv}=contactMask(walls);
  const sample=(x,z)=>{
    const [u,v]=uv(x,z);
    return data[Math.floor(v*height)*width+Math.floor(u*width)];
  };
  assert.ok(sample(2,2)<sample(2.5,2) && sample(2.5,2)<sample(3,2));
  assert.equal(sample(4,2),255);
  assert.equal(data[0],255);
  assert.deepEqual(contactMask([...walls,walls[0]]).data,data);
});

test('草地与铺装共享遮蔽纹理，切换地图时只释放一次',()=>{
  const root=new THREE.Group();
  function surface(name){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshStandardMaterial());
    m.name=name;
    m.material.userData._disposableCampusMat=true;
    root.add(m);
    return m;
  }
  const lawn=surface('草地'),road=surface('文昌校区·地面铺装'),other=surface('其他');
  applyContactShadows(root,lawn,walls);
  const map=lawn.material.aoMap;
  assert.equal(map,road.material.aoMap);
  assert.equal(map.format,THREE.RedFormat);
  assert.equal(map.channel,1);
  assert.equal(other.material.aoMap,null);
  assert.equal(root.children.length,3);
  assert.equal(road.geometry.attributes.uv1.count,road.geometry.attributes.position.count);
  let released=0;
  map.addEventListener('dispose',()=>released++);
  disposeCampusSubtree(root);
  assert.equal(released,1);
});

test('模型解码覆盖三种补位，预分配的顶点和索引均完整',()=>{
  for(const words of [[65535],[0,32768],[1,32767,65535]]){
    const data=btoa(String.fromCharCode(...words.flatMap(x=>[x&255,x>>8])));
    assert.equal(wordCount(data),words.length);
    assert.deepEqual([...decode(data)],words);
    assert.deepEqual([...decode(data,true)],[...new Int16Array(words)]);
  }
  for(const name of ['日新楼','食堂','艺术楼','主席台','操场北侧老楼']){
    world.root.getObjectByName(name).traverse(({geometry:g})=>{
      if(!g?.attributes.color)return;
      const {position,color,normal,uv}=g.attributes;
      assert.equal(color.count,position.count);
      assert.equal(normal.count,position.count);
      if(uv)assert.equal(uv.count,position.count);
      assert.ok(position.array.every(Number.isFinite));
      if(g.index){
        assert.equal(g.index.count%3,0);
        assert.ok(g.index.array.every(i=>i<position.count));
        assert.equal(new Set(g.index.array).size,position.count);
      }
    });
  }
});
