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
import { buildField } from './field.js';
import { addLandmarks } from './landmarks.js';
import { buildTrees } from './trees.js';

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
  addLandmarks({ ...tools, footprints, fill });
  buildTrees({ root, floor, footprints });
  flush();

  const teleports = Object.fromEntries(route.map(p => [p.id, { ...p, yaw: Math.PI, camOff: [7,8,16] }]));
  return {
    root, bounds, defaultSpawn, teleports, getGroundY: groundHeight,
    ...createCollision(footprints), update() {}
  };
}
