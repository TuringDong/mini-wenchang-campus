// Site coordinates in metres, using the original scene-data survey.
// With the gate at the bottom of the aerial, +u goes down and +v goes left.
// Align ground contacts, not roof pixels. Hidden edges retain the original survey.
import source from './scene-data.js';

const survey = source.data.buildings;
const models = new Map(source.objects.filter(o=>o.occupies && o.type==='solid')
  .map(o=>[JSON.stringify(o.ring),o]));
export const campus = [
  [202,142], [116,144], [-116,139], ...source.data.campus.slice(3,13),
  [49,-118], [73,-96], [92,-79], [129,-42], [144,-28], [164,-4], [182,7],[202,30]
];

// Each record references one existing building. The illustration, footprint and
// navigation all use the same ring, including the library behind the curved block.
export const blocks = [
  {id:'east-wing', index:0, name:'宿舍',height:21.9, wall:'#e4e1da',roof:'#e6e9ea'},
  {id:'gate-wing', index:2, name:'建设路沿街楼',height:14.6, wall:'#d4a597'},
  {id:'blue-hall', index:3, name:'食堂',height:25.91, roof:'#d2dce0', roofType:null,
    ring:[[-37,-26],[-39,-66],[-9,-68],[-8,-81],[15,-82],[17,-35],[7,-29],[7,-24]]},
  {id:'hall', index:4, name:'紫光楼',height:20.5,ring:[[20.8,-8.5],[41.8,-11.8],[51.3,46],[30,49]]},
  {id:'courtyard', index:7, name:'爨文化博物馆',height:5.8,style:'heritage',roofType:'tile',roof:'#ca8036',wall:'#a44632'},
  {id:'west-wing', index:12, name:'逸夫楼',height:10.8,style:'school',wall:'#9d5842',roof:'#ebe7dd'},
  {id:'center', index:14, name:'紫薇花活动中心'},
  {id:'annex', index:15, name:'活动中心后楼',height:7.3,roof:'#f2eee7'},
  {id:'library', index:16, name:'图书馆', height:19, wall:'#9f6256', roof:'#e2e6e4', style:'school'},
  // The long side follows the track. The return wing can be seen behind it.
  {id:'track-wing', index:17, name:'日新楼',height:18.25, wall:'#b68272', roof:'#e6e7e4',
    ring:[[-150,68],[-151,22],[-136,22],[-135,52],[-124,52],[-124,48.4],[-115,48.4],
      [-115,52],[-90,51],[-90,47.4],[-81,47.4],[-81,51],[-56,51],[-56,64]]},
  {id:'arc', index:18, name:'行政楼', height:18.25, wall:'#f3f5f6', roof:'#dee4e5',
    style:'plain', roofType:null},
  {id:'far-wing', index:19, name:'艺术楼',height:21.9}
].map(block => {
  const model = models.get(JSON.stringify(survey[block.index]));
  if (!model) throw new Error('Missing site footprint: ' + block.id);
  const material = { ...model.material };
  for (const key of ['wall','roof','style']) if (block[key]) material[key] = block[key];
  return { ...model, ...block, material, original:model };
});

function wing(id,name,ring,height,wall,style='school'){
  return {type:'solid',id,name,ring,height,occupies:true,material:{wall,style,roof:'#e7e6df',trim:'#f8f3e9',glass:'#536d77'}};
}
// Plan no. 15. Register the footprint and the Blender mesh to the same
// local frame, following the adjacent dormitory's south edge.
export function northHouseSite(x, depth) {
  const slope = .055;
  const scale = 1/Math.hypot(1, slope);
  return [-61.4+(x+depth*slope)*scale, -95.6+(depth-x*slope)*scale];
}
blocks.push(
  wing('residence','操场北侧老楼',[[-12,-6],[12,-6],[12,6],[-12,6]].map(([x,z])=>northHouseSite(x,z)),16.8,'#bcb6a8','plain'),
  wing('hall-side','紫光楼侧翼',[[25,59],[94,49],[98,73],[29,84]],20.5,'#a4503f'),
  wing('toilet','公共厕所',[[-152,-30],[-139,-30],[-139,1],[-152,1]],7.3,'#fafaf6','plain'),
  wing('old-dorm','老宿舍',[[116,134],[177,132],[177,141],[116,143]],18.25,'#9e5e4b'),
  wing('shops','沿街商铺',[[193,30],[201,32],[201,123],[193,123]],3.8,'#dbd3bb','plain')
);
export const southPath=[[-116,136],[-116,106],[-115,86],[-114,71],[-79,69],[-49,66],
  [-42,56],[-20,55],[22,54],[51,50],[82,45],[103,42]];

export const courtBanks = [
  // Corners follow the two long edges of each bank. One row per court.
  {id:'north-garden', ring:[[-17,105],[87,108],[87,133],[-17,132]], count:6, orange:[3]},
  {id:'east', ring:[[24,-24],[75,-33],[73,-60],[23,-57]], count:4, orange:[1,2,3]},
  {id:'front', ring:[[157,123],[150,15],[165,15],[172,123]], count:3, orange:[], longitudinal:true},
  {id:'front-middle',ring:[[173,107],[168,31],[180,31],[185,107]],count:2,orange:[],longitudinal:true},
  {id:'front-volley',ring:[[186,94],[182,44],[191,44],[191,94]],count:2,orange:[0,1],longitudinal:true}
];

// Keep the football pitch, goals and flags. Fit the track outside it without
// entering the stands, the rear corner building or the long classroom wing.
export function trackPoint([u,v]) {
  return [-89 + (u+90)*.88, -17 + (v+17)*.89];
}
export const track = source.ground[77].ring.map(trackPoint);
export const roads = [
  {name:'文昌街',width:10,pts:[[-182,143],[-162,143],[-20,145],[95,152],[217,152]]},
  {name:'建设路',width:12,pts:[[-154,-160],[20,-151],[53,-128],[96,-89],[134,-51],[157,-27],[189,2],[226,48]]}
];
// The track fence and the Rixin stair tower leave room for a narrower walkway.
export const rixinWalkway = [[-72,43],[-79,44.5],[-85,44.9],[-90,44.8],[-94,44.7],[-96,44.6]];
// The last stretch must fit between the north boundary and the track fence.
// Keep the old approach and narrow only the constrained end.
export const northWalkway = [[-78,-79.4464],[-97,-82.5],[-126.5,-83.85]];
export function walkwayWidths(path) {
  return path === rixinWalkway || path === northWalkway ? { pavement: 3, total: 3.6 } : { pavement: 4.9, total: 6.2 };
}

export const paths = [
  // Cross campus at the head of the steps, with access to each court bank.
  [[91,-44],[95,-19],[101,-3],[102,22],[103,48],[102,80],[100,99],[94,131]],
  [[139,-14],[142,4],[137,33],[133,57],[109,59],[102,59]],
  [[132,57],[149,55],[151,74],[153,100],[153,128]],
  // Links around the two sides of the main hall to the sunken plaza.
  [[96,-24],[81,-26],[49,-20],[18,-15],[0,-12],[-24,-14],[-43,-16]],
  southPath,
  [[-44,-83],[-43,-65],[-43,-40],[-42,-17],[-42,10],[-42,43],[-49,66],[-49,88],[-48,128]],
  [[-42,10],[-27,14],[-22,25]],
  [[-43,-65],[-56,-68],[-69,-78],northWalkway[0]],
  [[-42,43],[-60,42],rixinWalkway[0]],
  rixinWalkway,
  [rixinWalkway.at(-1),[-104,44],[-122,35],[-130,20],[-133,-12]],
  // Short connection to the south entrance of the north house.
  [[-44,-83],[-49,-85],[-62,-85.4],[-69,-85],[-73,-83.5],northWalkway[0]],
  // Outer lanes behind the gym and the running track.
  [[-44,-83],[0,-89],[20,-86]],
  [[-133,-12],[-133,-44],[-153,-46]],
  [[-43,12],[-44,28],[-24,28]],
  [[-48,128],[-48,136],[94,136],[94,131]],
  northWalkway,
];
