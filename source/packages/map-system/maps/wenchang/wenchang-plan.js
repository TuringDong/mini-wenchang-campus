// Survey-derived planning data for the workflow tools, in game coordinates.
// The oblique aerial constrains relative positions, not cadastral boundaries.
import { blocks, roads } from './core/layout.js';
import { mapBuildings, mapPaths, mapPitches, toLocal } from './core/plan.js';

export const PLAN = {
  meta: {mapName:'曲靖一中 · 文昌校区', sourceDesignPlan:'OSM + oblique aerial estimate'},
  buildings: blocks.map(({id, name, height}, i) => {
    const pts = mapBuildings[i];
    const xs = pts.map(p=>p[0]), zs = pts.map(p=>p[1]);
    return {id,name,height,pts,minX:Math.min(...xs),maxX:Math.max(...xs),
      minZ:Math.min(...zs),maxZ:Math.max(...zs)};
  }),
  roads: roads.map(({name,pts,width}) => ({id:name,width,pts:pts.map(toLocal)})),
  walkways: mapPaths,
  pitches: mapPitches
};
