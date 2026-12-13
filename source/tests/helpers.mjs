import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const dir = new URL('../packages/map-system/maps/wenchang/', import.meta.url);
const read = file => readFile(new URL(file, dir), 'utf8');
const manifest = JSON.parse(await read('manifest.json'));
export const map = await import(new URL(manifest.entry, dir));
export const world = map[manifest.exportName]();
export const html = await read('play.html');

export function checkSegments(points, blocked, label) {
  for (let i=1; i<points.length; i++) {
    const [x,z]=points[i-1], [u,v]=points[i];
    const samples=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*2));
    for(let j=0;j<=samples;j++){
      const a=x+(u-x)*j/samples, b=z+(v-z)*j/samples;
      assert.ok(!blocked(a,b), label+' at '+[a.toFixed(1),b.toFixed(1)]);
    }
  }
}
