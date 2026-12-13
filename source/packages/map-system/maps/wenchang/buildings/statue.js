import source from '../core/scene-data.js';
import { circle, high, zShift as statueZ } from '../core/plan.js';

export function buildStatue({ walls, footprints, fill }) {
  const stone={wall:'#beb4a3',roof:'#e2d8c5',style:'solid'};
  const edgeStone={wall:'#9d958a',roof:'#d0c4ab',style:'solid'};
  walls(circle(0,statueZ,1.86),0,.34,stone);
  walls(circle(0,statueZ,1.84),.34,.39,edgeStone);
  walls(circle(0,statueZ,1.29),.39,.69,stone);
  walls(circle(0,statueZ,1.27),.69,.735,edgeStone);
  footprints.push(circle(0,statueZ,1.88,18));
  for(const {vertices,color} of source.sculptureFaces){
    fill(vertices.map(([x,z,y])=>[x*1.15,(y-.734)*1.42+.734+high,z*1.15+statueZ]),color,true);
  }
}
