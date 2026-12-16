import { standSite } from '../core/stand-plan.js';
import { artSite } from '../core/art-plan.js';
import { southPath } from '../core/layout.js';
import { toLocal } from '../core/plan.js';
import { museumCamera, museumPoint } from '../core/museum-plan.js';

const [southX,southZ]=toLocal(southPath[0]);
const [libraryX,libraryZ]=toLocal([-116,106]);
const [museumX,museumZ]=museumPoint(0,7.7);
export const defaultSpawn = {x:0,z:79,y:0,yaw:Math.PI,camOff:[9,9,18]};
function stop(id,name,point,yaw,description){
  const [x,z]=toLocal(point);
  return {id,name,x,z,camera:[yaw,.21,8],description};
}
export const route = [
  {...stop('stand','主席台',standSite(0,16),2.662,'从主席台两侧上楼，沿蓝色长桌前的走廊看操场。'),camera:[2.662,.035,22]},
  {...stop('art','艺术楼',artSite(0,19),-1.31,'从跑道望向红砖折窗，沿白色台阶走到柱廊。'),camera:[-1.31,.025,32]},
  stop('rixin','日新楼',[-90,42],1.11,'沿田径场一侧进入普通教室。'),
  stop('dorm','宿舍',[-15,-89],-2.03,'每层都有配备两面镜子和吹风机的活动室。'),
  {...stop('canteen','食堂',[21,-55],.29,'浅灰弧顶下是玻璃门厅和黄色百叶，一层可参观打菜窗口、用餐区和餐具回收线。'),
    camera:[.29,.12,19]},
  {...stop('mingyue','明月亭',[-128,-12.7],-2.03,'公共厕所与跑道之间，沿小径走近重檐六角亭。'),camera:[-2.09,.035,11.6]},
  stop('plaza','下沉广场',[-2,30],-2.03,'从环形石阶走到拼花圆台，三根石柱后是绿荫花架。'),
  {id:'gate', name:'东门', x:0,z:79, camera:[.045,.13,19.5], description:'从校名墙和门房之间进入校园。'},
  {id:'south',name:'南门',x:southX,z:southZ,camera:[-1.96,.11,15.5],description:'从文昌街进入，沿行政楼旁的道路走向空中连廊。'},
  {id:'stairs', name:'入口台阶', x:0,z:36, camera:[.12,.27,9.4], description:'沿宽台阶上行，紫光楼逐渐出现在前方。'},
  {id:'statue', name:'孔子像', x:-2.1,z:1, camera:[-.31,.045,12.8], description:'穿过斑马线，浅石台上的孔子像正对紫光楼前的林荫道。'},
  {id:'hall', name:'紫光楼', x:0,z:-24.7, camera:[.12,.27,9.4], description:'抬头能看到红顶塔亭、红白立面和蓝色玻璃转角。'},
  {id:'center', name:'紫薇花活动中心', x:-100,z:33, camera:[-.30,.195,24], description:'入口两侧是三角格栅，门厅上方有金色招牌。'},
  {id:'field', name:'田径场', x:113,z:-132, camera:[2.39,.32,19], description:'从跑道和绿茵旁可以看到东侧朝西的蓝色看台、球门和旗杆。'},
  {id:'library', name:'图书馆', x:libraryX,z:libraryZ, camera:[-.53,.26,10], description:'弧形楼后方的红白楼，靠近文昌街。'},
  {id:'heritage', name:'爨文化博物馆', x:museumX,z:museumZ, camera:museumCamera, description:'北侧入口 · 穿过“南碑瑰宝”门楼进入爨园。'}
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
    [45,-50],[57,-62],[81,-86],...[[-44,-37],[-62,-37]].map(toLocal),[113,-132]
  ]},
  library: {start:'field', end:'library', points:[
    [-90,-14],[-80,5],[-66,22],[-55,33],[-50,42],[-49,66],
    [-65,69],[-82,70],[-110,71],[-114,71],[-115,86],[-116,106]
  ].map(toLocal)},
  heritage: {start:'field', end:'heritage', points:[
    ...[[-90,-14],[-80,5],[-66,22],[-55,33],[-50,42],[-49,66],[-65,69]].map(toLocal),
    [museumX,museumZ]
  ]}
};
