import * as THREE from '../../../../vendor/three/build/three.module.js';
import { bounds, groundHeight, high } from './plan.js';
import { defaultSpawn, route } from './routes.js';
import { createCollision } from './collision.js';
import { createSurfaces } from './surfaces.js';
import { createBuildingTools, buildBuildings } from './buildings.js';
import { buildPaving } from './paving.js';
import { buildGate } from './gate.js';
import { buildMuseumEntrance } from './museum-entrance.js';
import { buildStatue } from './statue.js';
import { buildSouthGate } from './south-gate.js';
import { buildPlaza } from './plaza.js';
import { buildMingyue } from './mingyue.js';
import { buildField } from './field.js';
import { addLandmarks } from './landmarks.js';
import { buildTrees } from './trees.js';
import { buildWildlife } from './wildlife.js';

// Preserve the public map API used by walk.js and the campus loader.
export { bounds, groundHeight, mapBuildings, mapOutline, mapPitches, toLocal } from './plan.js';
export { guidePoints, route, tours } from './routes.js';

export function buildWenchangWorld() {
  const root = new THREE.Group();
  root.name = '文昌校区试玩';
  const footprints = [];
  const { fill, floor, flush } = createSurfaces(root);
  const tools = createBuildingTools({ root, fill, footprints });

  buildPaving({ root, floor, box: tools.box, walls: tools.walls });
  buildGate(tools);
  buildBuildings({ walls: tools.walls, footprints });
  buildMuseumEntrance(root, high, footprints);
  buildStatue({ walls: tools.walls, footprints, fill });
  buildField({ root, fill });
  for(const build of [addLandmarks,buildSouthGate,buildPlaza,buildMingyue]){
    build({ ...tools, footprints, fill });
  }
  const perches=buildTrees({ root, footprints });
  flush();
  const update = buildWildlife(root,perches);

  const teleports = Object.fromEntries(route.map(p => [p.id, { ...p, yaw: Math.PI, camOff: [7,8,16] }]));
  return {
    root, bounds, defaultSpawn, teleports, getGroundY: groundHeight,
    ...createCollision(footprints), update
  };
}
