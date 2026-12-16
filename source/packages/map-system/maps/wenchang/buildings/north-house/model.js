import { createTiledBuilding } from '../tiled-building.js';
import { northHouseSite } from '../../core/layout.js';
import batches from './mesh.js';

export function createNorthHouse(){
  return createTiledBuilding('操场北侧老楼',batches,northHouseSite(0,0),northHouseSite(1,0),
    (x,y,z)=>x<.3 && z>3.9 && z<5.7 && y<16 ? .61 : 1);
}
