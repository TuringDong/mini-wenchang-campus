import { southPath } from './layout.js';
import { toLocal } from './plan.js';
import { museumCamera, museumPoint } from './museum-entrance.js';

const [southX,southZ]=toLocal(southPath[0]);
const [libraryX,libraryZ]=toLocal([-116,106]);
const [museumX,museumZ]=museumPoint(0,7.7);
export const defaultSpawn = {x:0,z:79,y:0,yaw:Math.PI,camOff:[9,9,18]};
export const route = [
  {id:'gate', name:'东门', x:0,z:79, camera:[.12,.21,15.5], description:'从校名墙和门房之间进入校园。'},
  {id:'south',name:'南门',x:southX,z:southZ,camera:[-2.03,.23,11],description:'从北园路进入，沿行政楼旁的道路走向空中连廊。'},
  {id:'stairs', name:'入口台阶', x:0,z:36, camera:[.12,.27,9.4], description:'沿宽台阶上行，紫光楼逐渐出现在前方。'},
  {id:'statue', name:'孔子像', x:4.2,z:-4.4, camera:[.52,.27,6.6], description:'浅色拱手立像立在深色双层圆台上。'},
  {id:'hall', name:'紫光楼', x:0,z:-24.7, camera:[.12,.27,9.4], description:'抬头能看到红顶塔亭、红白立面和蓝色玻璃转角。'},
  {id:'center', name:'紫薇花活动中心', x:-100,z:33, camera:[-.30,.195,24], description:'入口两侧是三角格栅，门厅上方有金色招牌。'},
  {id:'field', name:'田径场', x:113,z:-132, camera:[2.39,.32,19], description:'从跑道和绿茵旁可以看到蓝色看台、球门和旗杆。'},
  {id:'library', name:'图书馆', x:libraryX,z:libraryZ, camera:[-.53,.26,10], description:'弧形楼后方的红白楼，靠近北园路。'},
  {id:'heritage', name:'爨文化博物馆', x:museumX,z:museumZ, camera:museumCamera, description:'南碑瑰宝门楼 · 可穿过门洞'}
];
export const guidePoints = [
  [0,68],[0,52],[0,36],[0,13],[4.2,1],[4.2,-5],[4.2,-12],[0,-24.7]
];
export const tours = {
  south: {start:'south',end:'stairs',points:[...southPath.slice(1).map(toLocal),[-30,28],[-15,34],[0,36]]},
  entry: {start:'gate', end:'hall', points:guidePoints},
  center: {start:'stairs', end:'center', points:[
    [-12,37],[-36,37],[-60,37],[-84,37],[-96,35],[-100,33]
  ]},
  field: {start:'hall', end:'field', points:[
    [12,-25],[20,-23],[32,-19],[37,-19],[39,-26],[43,-38],
    [45,-50],[57,-62],[81,-86],[93,-98],[94,-104],[103,-116],[113,-132]
  ]},
  library: {start:'field', end:'library', points:[
    [-90,-14],[-80,5],[-66,22],[-55,33],[-50,42],[-49,66],
    [-65,69],[-82,70],[-110,71],[-114,71],[-115,86],[-116,106]
  ].map(toLocal)},
  heritage: {start:'field', end:'heritage', points:[
    [103,-116],[94,-104],[82,-104],[70,-110],[58,-116],[46,-123],[34,-129],[22,-133],
    [10,-137],[-2,-142],[-14,-147],[-18,-150],[-31,-152],[-40,-158],[-46,-170],[museumX,museumZ]
  ]}
};
