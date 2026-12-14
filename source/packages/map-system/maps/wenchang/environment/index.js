import { addCourtyardDetails } from './courtyard-details.js';
import { buildPlaza } from './plaza.js';
import { buildMingyue } from './mingyue.js';
import { buildTrees } from './trees.js';
export { buildWildlife } from './wildlife.js';

export function buildEnvironment(garden) {
  addCourtyardDetails(garden);
  buildPlaza(garden);
  buildMingyue(garden);
  return buildTrees(garden);
}
