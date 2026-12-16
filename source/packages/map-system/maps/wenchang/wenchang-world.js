import { applyContactShadows } from './terrain/contact-shadows.js';
import * as THREE from '../../../../vendor/three/build/three.module.js';
import { bounds, groundHeight } from './core/plan.js';
import { defaultSpawn, route } from './gameplay/routes.js';
import { createCollision } from './core/collision.js';
import { finishExterior } from './buildings/finish.js';
import { createSurfaces } from './core/surfaces.js';
import { createBuildingTools, buildArchitecture, buildLandmarks } from './buildings/index.js';
import { buildFences } from './terrain/fences.js';
import { buildTerrain, buildField, turfColor } from './terrain/index.js';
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
  // Keep exterior shading off the ground, vegetation and room materials.
  const firstBuilding = root.children.length;
  const exterior = createSurfaces(root);
  const buildingTools = createBuildingTools({ root, fill: exterior.fill, footprints });
  const firstWall=footprints.length;
  buildArchitecture({ root, tools: buildingTools, footprints, fill: exterior.fill });
  const contacts=footprints.slice(firstWall);
  buildLandmarks({ ...buildingTools, footprints, fill: exterior.fill });
  exterior.flush();
  for (const object of root.children.slice(firstBuilding)) object.traverse(finishExterior);
  buildField({ root, fill });
  buildFences({ root, ...tools, fill, footprints });
  const perches = buildEnvironment({ ...tools, root, footprints, fill });
  const ground=flush();
  if(typeof document!=='undefined')applyContactShadows(root,ground.get(turfColor),contacts);
  const update = buildWildlife(root, perches);

  const teleports = Object.fromEntries(route.map(p => [p.id, { ...p, yaw: Math.PI, camOff: [7,8,16] }]));
  return {
    root, bounds, defaultSpawn, teleports, getGroundY: groundHeight,
    ...createCollision(footprints), update
  };
}
