import { createTiledBuilding } from '../tiled-building.js';
import batches from './mesh.js';

export function createCanteen(){
  return createTiledBuilding('食堂',batches,[-11,-53],[-10,-53],(x,y,z)=>{
    // Upper hall below the projecting barrel roof.
    if(y>14.95 && y<22.4 && x<11.5 && z>=-10.3 && z<=23.3)return .82;
    return 1;
  });
}
