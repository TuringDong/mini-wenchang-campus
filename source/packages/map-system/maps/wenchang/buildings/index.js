import { createNorthHouse } from './north-house/model.js';
import { blocks } from '../core/layout.js';
import { createCanteen } from './canteen/model.js';
import { createStand } from './stand/model.js';
import { standFootprints } from '../core/stand-plan.js';
import { createArtBuilding } from './art/model.js';
import { artFootprints } from '../core/art-plan.js';
import { createRixin } from './rixin/model.js';
import { rixinFootprints } from '../core/rixin-plan.js';
import { high, toLocal } from '../core/plan.js';
import { buildBuildings } from './buildings.js';
import { buildGate } from './gate.js';
import { buildMuseumEntrance } from './museum-entrance.js';
import { buildStatue } from './statue.js';
import { addLandmarks } from './landmarks.js';
import { buildSouthGate } from './south-gate.js';

export { createBuildingTools } from './buildings.js';

export function buildArchitecture({ root, tools, footprints, fill }) {
  buildGate(tools,root);
  buildBuildings({ walls: tools.walls, footprints });
  root.add(createRixin());
  footprints.push(...rixinFootprints(toLocal));
  root.add(createCanteen());
  root.add(createStand());
  footprints.push(...standFootprints(toLocal));
  root.add(createNorthHouse());
  footprints.push(blocks.find(block=>block.id==='residence').ring.map(toLocal));
  root.add(createArtBuilding());
  footprints.push(...artFootprints(toLocal));
  buildMuseumEntrance(root, high, footprints);
  buildStatue({ walls: tools.walls, footprints, fill });
}

export function buildLandmarks(tools) {
  addLandmarks(tools);
  buildSouthGate(tools);
}
