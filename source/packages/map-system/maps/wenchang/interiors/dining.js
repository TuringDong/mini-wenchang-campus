import * as THREE from '../../../../../vendor/three/build/three.module.js';
import {space,windowBay,table,white,steel,wood} from './room-shell.js';

const teal='#16605b', silver='#b8c5c8', gold='#e0a446';
function sign(r,text,x,z,w,back=false,color=teal,y=2.48){
  r.panel(x,y,z,w,.53,(ctx,W,H)=>{
    ctx.fillStyle=color;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ffde92';ctx.fillRect(0,H-7,W,7);
    ctx.fillStyle='#fffaf1';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 81px "Microsoft YaHei", sans-serif';
    ctx.fillText(text,W/2,H/2,W-42);
  },{size:[Math.round(w*260),138],yaw:back?Math.PI:0});
}

function service(r){
  const {box,shell,lamp,block}=r;
  // Front counter, pass-through windows and a separate preparation aisle.
  box('porcelain',0,.48,-7,24,.96,1.14,'#e5d7bd');
  box('steel',0,.98,-7,24,.07,1.27,silver);
  shell('plaster',0,3.41,-7.4,26,2.38,.28,white);
  block(0,-8.67,26,4.8);
  const menu=['米饭','家常小炒','时令蔬菜','蒸菜','卤味','炖菜','米线','汤粥'];
  for(let j=0;j<=8;j++){
    const x=-12+3*j;
    box('steel',x,1.6,-7.32,.1,1.3,.12,silver);
    if(j===8)break;
    const u=x+1.5;
    sign(r,'0'+(j+1)+'   '+menu[j],u,-7.24,2.97,false,j===0||j===7?'#a94a32':teal);
    lamp(u,2.2,-7.16,2.76,.045,.28,'#fff1d4');
    box('glass',u,1.47,-6.83,2.86,.53,.028,'#dceef0');
    box('steel',u,1.75,-6.83,2.93,.04,.045,silver);
    for(const s of [-1,1]){
      box('steel',u+s*1.39,1.39,-6.83,.032,.76,.032,silver);
      box('paint',u+s*.65,.004,-5.12,.04,.006,2.16,gold);
      box('steel',u+s*.65,1,-10.38,1.22,2,.91,silver);
      for(const h of [.96,1.48,1.94])box('slate',u+s*.65,h,-9.91,1.17,.035,.03,steel);
    }
    box('slate',u+.99,1.16,-6.53,.27,.29,.16,steel,0,-.25);
    lamp(u+.99,1.19,-6.44,.21,.09,.025,'#88dfce');
    for(let k=0;k<4;k++){
      const a=u-.97+k*.5;
      box('steel',a,1.068,-7.08,.47,.12,.42,silver);
      box('porcelain',a,1.13,-7.08,.416,.014,.365,
        j===0?white:['#b65b32','#78933d','#e4af44','#964c31'][(j+k)%4]);
    }
  }
  for(const s of [-1,1]){
    box('porcelain',s*12.5,1.13,-7.4,1,2.26,.3,white);
    const x=s*10.55;
    box('steel',x,.46,-3.28,2.7,.92,.84,silver);
    block(x,-3.28,2.7,.84);
    for(let i=-2;i<=2;i++)for(let j=0;j<6;j++)
      box('steel',x+i*.49,.936+.031*j,-3.28,.46,.027,.35,silver);
    box('oak',x,1.91,-3.66,2.7,.57,.08,wood);
    for(const t of [-1,1])box('steel',x+t*1.29,1.27,-3.66,.04,.76,.04,steel);
    sign(r,'自取餐盘',x,-3.61,2.68,false,teal,1.91);
  }
}

function returns(r){
  const {box,cylinder,block}=r;
  block(8.49,10.16,9,1.68);
  box('steel',8.45,.42,10.18,8.87,.84,1.32,silver);
  box('enamel',8.6,.866,10.1,5.9,.05,.76,'#277aa6');
  for(const z of [9.69,10.51])box('steel',8.6,.91,z,6.04,.14,.06,silver);
  for(const [x,label] of [[4.86,'筷勺分类'],[8.58,'餐盘回收   ←'],[11.76,'清洗间']]){
    sign(r,label,x,9.45,x===8.58?4:2.16,true,teal);
  }
  box('porcelain',8.35,3.42,9.68,9.3,2.4,.44,white);
  for(const x of [4.49,5.19]){
    cylinder('steel',x,.91,10.09,.5,.15,silver);
    cylinder('slate',x,.99,10.09,.426,.012,'#242e33');
    for(let i=-3;i<=3;i++)cylinder('oak',x+i*.035,1.06,10+.025*(i%3),.015,.16,wood);
  }
  box('steel',5.85,1.06,10.1,.68,.34,.89,silver);
  box('steel',12.11,1.55,10.13,1.58,1.42,1.39,silver);
  box('slate',11.306,1.09,10.1,.035,.48,.85,'#182f38');
  const plate=new THREE.BoxGeometry(.5,.034,.36);
  const bowl=new THREE.CylinderGeometry(.114,.066,.109,24,1,true);
  const metal=new THREE.MeshStandardMaterial({name:'steel',color:'#d3dcdf',metalness:.55,roughness:.28,side:THREE.DoubleSide});
  const trays=Array.from({length:5},()=>{
    const tray=new THREE.Mesh(plate,metal);
    const dish=new THREE.Mesh(bowl,metal);
    dish.position.set(.07,.071,0);
    tray.add(dish);r.scene.add(tray);
    return tray;
  });
  return time=>trays.forEach((tray,i)=>{
    const t=(time*.31+i*1.12)%5.6;
    tray.position.set(5.99+t,.909,10.1);
    tray.visible=t<5.58;
  });
}

export function diningRoom(){
  const r=space(26,22,white,4.6);
  for(const s of [-1,1]){
    for(let z=-4.6;z<9;z+=3)windowBay(r,s*13,z,2.88);
    for(const z of [-2.6,3.05,8.6]){
      r.box('porcelain',s*5.65,2.3,z,.49,4.6,.49,white);
      r.box('oak',s*5.65,.64,z,.52,1.28,.52,wood);
      r.block(s*5.65,z,.52,.52);
    }
    const x=s*2;
    r.lamp(x,1.28,10.95,2.535,2.56,.05,'#d8ecf6');
    for(const a of [-1.25,0,1.25])r.box('steel',x+a,1.29,10.87,.07,2.58,.08,steel);
    sign(r,s<0?'入口':'出口',x,10.82,2.5,true,teal,2.86);
    for(const z of [-5,5])r.lightAt(s*5,3.84,z,0xfff4de,17,10);
  }
  service(r);
  const update=returns(r);
  for(const x of [-10,-7.6,-4.4,-2,2,4.4,7.6,10])for(const z of [-1.4,1.4,4.4,7.2]){
    table(r,x,z,1.74,.83,'#e7d7c4');
    r.box('enamel',x,.744,z,1.75,.021,.84,'#366e65');
    for(const s of [-1,1])for(const a of [-.43,.43]){
      const u=x+a,v=z+s*.66;
      r.box('walnut',u,.45,v,.42,.045,.4,wood);
      r.box('walnut',u,.81,v+s*.19,.43,.13,.045,wood);
      for(const b of [-.17,.17])for(const q of [-1,1]){
        const h=q===s?.8:.44;
        r.box('oak',u+b,h/2,v+q*.17,.036,h,.035,wood);
      }
    }
    r.block(x,z,1.76,1.77);
  }

  // Wash basins on the entry side.
  r.box('porcelain',-7.4,.44,10.42,5.7,.88,.92,white);
  r.block(-7.4,10.42,5.7,.92);
  for(let i=0;i<6;i++){
    const x=-9.66+i*.9;
    r.box('steel',x,.887,10.38,.72,.03,.53,steel);
    r.cylinder('steel',x,1.05,10.74,.045,.34,silver);
    r.box('steel',x,1.21,10.61,.05,.05,.31,silver);
  }
  sign(r,'洗手区',-7.4,10.92,2.7,true);
  update(0);
  return {...r.finish([{name:'中间过道',x:0,z:9.53,yaw:0,pitch:.06},
    {name:'打菜窗口',x:-5.1,z:-3.54,yaw:-.47,pitch:.035},
    {name:'靠窗餐桌',x:-11.86,z:3,yaw:-.93,pitch:.19},
    {name:'碗筷回收',x:6.42,z:7.74,yaw:-2.59,pitch:.09},
    {name:'洗手区',x:-6.25,z:7.81,yaw:2.79,pitch:.16}]),update};
}
