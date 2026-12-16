import { createTiledBuilding } from '../tiled-building.js';
import { artOrigin, artSite } from '../../core/art-plan.js';
import batches from './mesh.js';

export function createArtBuilding(){
  const shade=(x,y,z)=>y<4.89 && Math.abs(x)<5.7 && z>=-3.46 && z<2.2 ? .58+.1*z : 1;
  return createTiledBuilding('艺术楼',batches,artOrigin,artSite(1,0),shade,{
    pitch:[.26,.18],tileName:'red',railNames:['metal'],
    pattern:{joint:2,stagger:true},body:'主体与柱廊'
  });
}
