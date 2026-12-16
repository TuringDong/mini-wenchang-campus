import assert from 'node:assert/strict';
import test from 'node:test';
import { world } from './helpers.mjs';
import { inspectBuildings } from '../packages/map-system/maps/wenchang/buildings/measure.js';

test('五处外观尺寸和窗带符合基准，日新楼楼板交叉验证为五六五层',()=>{
  const rows=inspectBuildings(world.root);
  assert.equal(rows.length,5);
  assert.deepEqual(rows.flatMap(r=>r.issues),[]);
  const {sections}=rows.find(r=>r.name==='日新楼');
  assert.deepEqual(sections.map(s=>[s.bands.length,s.decks]),[[5,5],[6,6],[5,5]]);
});

test('独立检出宽度变化、日新楼中段窗带缺失及模型缺失',()=>{
  const building=world.root.getObjectByName('日新楼').clone();
  building.scale.x*=1.1;
  const glass=building.getObjectByName('日新楼·窗玻璃');
  glass.geometry=glass.geometry.clone();
  const p=glass.geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>18)p.setY(i,17);
  const rows=inspectBuildings(building);
  const r=rows.find(row=>row.name==='日新楼');
  assert.ok(r.issues.some(s=>s.startsWith('宽')));
  assert.ok(r.issues.some(s=>s.startsWith('中段')));
  assert.equal(r.sections[1].decks,6);
  assert.ok(rows.find(row=>row.name==='食堂').issues.length);
});
