import source from './scene-data.js';
import { circle, high, zShift as statueZ } from './plan.js';

export function buildStatue({ walls, footprints, fill }) {
  const stone={wall:'#333e43',roof:'#516060',style:'solid'};
  const edgeStone={wall:'#47585d',roof:'#606f70',style:'solid'};
  walls(circle(0,statueZ,1.86),0,.34,stone);
  walls(circle(0,statueZ,1.84),.34,.39,edgeStone);
  walls(circle(0,statueZ,1.29),.39,.69,stone);
  walls(circle(0,statueZ,1.27),.69,.735,edgeStone);
  footprints.push(circle(0,statueZ,1.88,18));
  for(const {vertices,color} of source.sculptureFaces){
    fill(vertices.map(([x,z,y])=>[x,y+high,z+statueZ]),color,true);
  }
}
