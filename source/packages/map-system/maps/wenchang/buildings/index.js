import { high } from '../core/plan.js';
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
  buildMuseumEntrance(root, high, footprints);
  buildStatue({ walls: tools.walls, footprints, fill });
}

export function buildLandmarks(tools) {
  addLandmarks(tools);
  buildSouthGate(tools);
}
