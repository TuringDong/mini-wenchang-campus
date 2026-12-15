import * as THREE from '../../../../vendor/three/build/three.module.js';
import { bounds, groundHeight } from './core/plan.js';
import { defaultSpawn, route } from './gameplay/routes.js';
import { createCollision } from './core/collision.js';
import { createSurfaces } from './core/surfaces.js';
import { createBuildingTools, buildArchitecture, buildLandmarks } from './buildings/index.js';
import { buildFences } from './terrain/fences.js';
import { buildTerrain, buildField } from './terrain/index.js';
import { buildEnvironment, buildWildlife } from './environment/index.js';

// Preserve the public map API used by walk.js and the campus loader.
export { bounds, groundHeight, mapBuildings, mapOutline, mapPitches, toLocal } from './core/plan.js';
export { guidePoints, route, tours } from './gameplay/routes.js';

export function buildWenchangWorld() {
  const root = new THREE.Group();
  root.name = '文昌校区试玩';
  const footprints = [];
  const { fill, floor, flush } = createSurfaces(root);
  const tools = createBuildingTools({ root, fill, footprints });

  // Surface batches must be flushed after the gardens and before wildlife.
  buildTerrain({ root, floor, box: tools.box, walls: tools.walls });
  buildArchitecture({ root, tools, footprints, fill });
  buildField({ root, fill });
  buildFences({ ...tools, fill, footprints });
  buildLandmarks({ ...tools, footprints, fill });
  const perches = buildEnvironment({ ...tools, root, footprints, fill });
  flush();
  const update = buildWildlife(root, perches);

  const teleports = Object.fromEntries(route.map(p => [p.id, { ...p, yaw: Math.PI, camOff: [7,8,16] }]));
  return {
    root, bounds, defaultSpawn, teleports, getGroundY: groundHeight,
    ...createCollision(footprints), update
  };
}
