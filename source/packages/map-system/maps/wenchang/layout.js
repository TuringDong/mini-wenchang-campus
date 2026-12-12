// Site coordinates in metres, using the original scene-data survey.
// With the gate at the bottom of the aerial, +u goes down and +v goes left.
// Align ground contacts, not roof pixels. Hidden edges retain the original survey.
import source from './scene-data.js';

const survey = source.data.buildings;
const models = new Map(source.objects.filter(o=>o.occupies && o.type==='solid')
  .map(o=>[JSON.stringify(o.ring),o]));
export const campus = [
  [181,134], [116,138], ...source.data.campus.slice(3,13),
  [49,-118], [73,-96], [92,-79], [129,-42], [144,-28], [164,-4], [181,7]
];

// Each record references one existing building. The illustration, footprint and
// navigation all use the same ring, including the library behind the curved block.
export const blocks = [
  {id:'east-wing', index:0, name:'右侧围合楼群', wall:'#e4e1da',roof:'#e6e9ea'},
  {id:'gate-wing', index:2, name:'建设路沿街楼', wall:'#d4a597'},
  {id:'blue-hall', index:3, name:'蓝顶场馆', roof:'#89cced', roofType:null,
    ring:[[-37,-26],[-39,-61],[-7,-63],[-6,-76],[15,-77],[17,-35],[7,-29],[7,-26]]},
  {id:'hall', index:4, name:'紫光楼'},
  {id:'courtyard', index:7, name:'庭院配楼'},
  {id:'west-wing', index:12, name:'球场旁小楼'},
  {id:'center', index:14, name:'紫薇花活动中心'},
  {id:'annex', index:15, name:'活动中心后楼'},
  {id:'library', index:16, name:'图书馆', height:19, wall:'#9f6256', roof:'#e2e6e4', style:'school'},
  // The long side follows the track. The return wing can be seen behind it.
  {id:'track-wing', index:17, name:'田径场侧楼', wall:'#b68272', roof:'#e6e7e4',
    ring:[[-150,68],[-151,22],[-136,22],[-135,52],[-107,52],[-107,47],
      [-94,47],[-94,52],[-71,51],[-72,46],[-57,45],[-56,64]]},
  {id:'arc', index:18, name:'弧形楼', height:17, wall:'#f3f5f6', roof:'#dee4e5',
    style:'plain', roofType:null},
  {id:'far-wing', index:19, name:'田径场后楼'}
].map(block => {
  const model = models.get(JSON.stringify(survey[block.index]));
  if (!model) throw new Error('Missing site footprint: ' + block.id);
  const material = { ...model.material };
  for (const key of ['wall','roof','style']) if (block[key]) material[key] = block[key];
  return { ...model, ...block, material, original:model };
});

export const courtBanks = [
  // Corners follow the two long edges of each bank. One row per court.
  {id:'north-garden', ring:[[-17,105],[87,108],[87,133],[-17,132]], count:6, orange:[3]},
  {id:'east', ring:[[22,-22],[76,-31],[74,-61],[20,-57]], count:3, orange:[1,2]},
  {id:'front', ring:[[155,127],[155,10],[178,10],[178,127]], count:3, orange:[]}
];

// Keep the football pitch, goals and flags. Fit the track outside it without
// entering the stands, the rear corner building or the long classroom wing.
export function trackPoint([u,v]) {
  return [-89 + (u+90)*.88, -17 + (v+17)*.89];
}
export const track = source.ground[77].ring.map(trackPoint);
export const roads = [
  {name:'北园路',width:10,pts:[[-182,143],[-162,143],[-20,145],[95,147],[217,148]]},
  {name:'建设路',width:12,pts:[[-154,-160],[20,-151],[53,-128],[96,-89],[134,-51],[157,-27],[189,2],[226,48]]}
];
export const paths = [
  // Cross campus at the head of the steps, with access to each court bank.
  [[91,-44],[95,-19],[101,-3],[102,22],[103,48],[102,80],[100,99],[100,131]],
  [[139,-14],[142,4],[137,33],[133,57],[109,59],[102,59]],
  [[132,57],[151,55],[152,74],[153,100],[153,131]],
  [[100,99],[94,102],[66,104],[35,101],[21,101],[2,102],[-17,101],[-48,99]],
  // Links around the two sides of the main hall to the sunken plaza.
  [[96,-24],[81,-26],[49,-20],[18,-15],[0,-12],[-24,-14],[-43,-16]],
  [[99,47],[76,44],[56,43],[55,34]],
  [[26,54],[20,48],[3,48],[-18,47],[-42,43],[-51,41]],
  [[-44,-83],[-43,-65],[-43,-40],[-42,-17],[-42,10],[-42,43],[-49,66],[-49,88],[-48,128]],
  [[-42,10],[-27,14],[-22,25]],
  [[-43,-65],[-56,-68],[-69,-78],[-97,-81],[-127,-85]],
  [[-42,43],[-60,41],[-80,44],[-104,43],[-122,35],[-130,20],[-133,-12]],
  // Library lane between the back of the curved building and the library.
  [[-155,12],[-156,42],[-156,74],[-126,74]],
  [[-49,69],[-79,69],[-110,71],[-125,71],[-127,87],[-124,107],[-123,131]],
  [[-42,65],[-36,68],[-15,70],[17,71],[24,69]],
  [[91,-44],[80,-53],[74,-66],[55,-66],[20,-67],[20,-86],[0,-89],[-44,-83]],
  [[20,-67],[20,-35],[19,-22],[18,-15]],
  [[-133,-12],[-133,12],[-155,12]],
  [[-133,-12],[-133,-44],[-153,-46]],
  [[-43,12],[-44,28],[-24,28]],
  [[-48,128],[-48,136],[98,136],[100,131]],
  [[-125,71],[-126,74]]
];
