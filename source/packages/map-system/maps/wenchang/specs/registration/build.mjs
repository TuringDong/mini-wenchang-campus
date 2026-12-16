// Read-only local registration of campus survey coordinates onto the supplied plan.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { blocks, campus, courtBanks, paths, track, trackPoint } from '../../core/layout.js';
import { standSite } from '../../core/stand-plan.js';
import source from '../../core/scene-data.js';

const [, , image, dir] = process.argv;
if(!image || !dir) throw Error('node build.mjs <plan.jpg> <output-directory>');
const jpg = readFileSync(image);
const hash = createHash('sha256').update(jpg).digest('hex');
if(hash !== '487e52d7034dcf3cae44a4b1c8366e505615401ce1da2cbdb5bf81e2e8ce50c9') throw Error('Plan changed. Recheck pixel anchors and image size before fitting.');
const pitch=source.ground[86].ring.map(trackPoint);
const line=source.ground[93].ring.map(trackPoint);
const kick=[line[0].map((v,i)=>(v+line[1][i])/2)];
const stand=[[-14,-4],[14,-4],[14,4],[-14,4]].map(p=>standSite(...p));
const rings=Object.fromEntries([...blocks,...courtBanks].map(o=>[o.id,o.ring]));
Object.assign(rings,{campus,track,pitch,kick,stand});
const names=Object.fromEntries(blocks.map(b=>[b.id,b.name]));
Object.assign(names,{stand:'主席台',track:'跑道',pitch:'足球场',east:'东侧球场','north-garden':'北园路球场',front:'门前球场',campus:'校园边界'});
const groups=[
  [
    ["campus",7,375,321,"西北校界转角"],
    ["east-wing",1,820,182,"宿舍东北角"],
    ["gate-wing",0,1003,331,"沿街楼北端"],
    ["courtyard",0,667,713,"博物馆独立方楼西北角"],
    ["arc",7,548,824,"行政楼西南角"],
    ["center",3,1072,820,"活动中心西南角"]
  ],
  [
    ["hall",0,836,510,"紫光楼西北角"],
    ["hall",2,913,649,"紫光楼东南角"],
    ["hall-side",1,992,653,"紫光楼侧翼东北角"],
    ["annex",2,960,786,"活动中心后楼西南角"],
    ["track-wing",13,655,676,"日新楼东南角"],
    ["blue-hall",0,686,460,"食堂西南角"],
    ["track-wing",0,393,704,"日新楼西南角"],
    ["west-wing",0,744,730,"球场旁小楼西北角"],
    ["kick",0,549,465,"足球场中圈"]
  ],
  [
    ["far-wing",1,379,333,"艺术楼西北角"],
    ["library",3,376,727,"图书馆西北角"],
    ["residence",0,586,274,"北侧老楼西北角"],
    ["residence",2,646,303,"北侧老楼东南角"],
    ["blue-hall",1,680,374,"食堂西北角"],
    ["blue-hall",4,817,305,"食堂东北角"],
    ["track-wing",2,407,592,"日新楼短翼东北角"],
    ["old-dorm",0,1071,844,"老宿舍西端"],
    ["old-dorm",2,1355,879,"老宿舍东南角"],
    ["library",4,444,721,"图书馆东北角"],
    ["far-wing",2,442,326,"艺术楼东北角"],
    ["north-garden",0,743,785,"北园路球场西北角"],
    ["north-garden",1,950,789,"北园路球场东北角"],
    ["pitch",1,485,383,"足球场西北角"],
    ["pitch",3,615,549,"足球场东南角"],
    ["pitch",0,503,560,"足球场西南角"],
    ["pitch",2,598,372,"足球场东北角"]
  ]
];
const rows=groups.flatMap((g,type)=>g.map(([id,i,x,y,name],n)=>{
  const [u,v]=rings[id][i];
  return {key:'CQR'[type]+String(n+1).padStart(2,'0'),type,id,i,name,u,v,x,y};
}));
const controls=rows.filter(p=>!p.type);
const sum=(list,f)=>list.reduce((s,p)=>s+f(p),0);
function fit(controls){
  const mean=k=>sum(controls,p=>p[k])/controls.length;
  const [u0,v0,x0,y0]=['u','v','x','y'].map(mean);
  const ss=sum(controls,p=>(p.u-u0)**2+(p.v-v0)**2);
  const a=sum(controls,p=>(p.u-u0)*(p.x-x0)+(p.v-v0)*(p.y-y0))/ss;
  const b=sum(controls,p=>(p.u-u0)*(p.y-y0)-(p.v-v0)*(p.x-x0))/ss;
  const tx=x0-a*u0+b*v0,ty=y0-b*u0-a*v0,scale=Math.hypot(a,b);
  const project=([u,v])=>[tx+a*u-b*v,ty+b*u+a*v];
  const inverse=([x,y])=>[(a*(x-tx)+b*(y-ty))/scale**2,(a*(y-ty)-b*(x-tx))/scale**2];
  return {a,b,tx,ty,scale,project,inverse};
}
const {a,b,tx,ty,scale,project,inverse}=fit(controls);
for(const p of rows){
  const [px,py]=project([p.u,p.v]),[u,v]=inverse([p.x,p.y]);
  const du=u-p.u,dv=v-p.v;
  Object.assign(p,{px,py,du,dv,err:Math.hypot(du,dv)});
  const xy=project([u,v]);
  if(!(Math.hypot(xy[0]-p.x,xy[1]-p.y)<1e-7))throw Error(p.name);
}
const stats=groups.slice(0,2).map((g,type)=>{
  const r=rows.filter(p=>p.type===type);
  return {n:r.length,rmse:Math.sqrt(sum(r,p=>p.err**2)/r.length),max:Math.max(...r.map(p=>p.err))};
});
const data={hash,a,b,tx,ty,scale,angle:Math.atan2(b,a)*180/Math.PI,stats,rows,rings,names,paths};
console.log({a,b,tx,ty,scale,angle:data.angle,stats});
for(const p of rows)console.log(p.key,p.name,p.err.toFixed(1));
mkdirSync(dir,{recursive:true});
const save=(name,content)=>writeFileSync(join(dir,name),content);
save('registration.json',JSON.stringify(data,null,2));
const csv=['点号,类别,对象,顶点序号,位置,模型u米,模型v米,图纸x像素,图纸y像素,投影x像素,投影y像素,图纸减模型Δu米,图纸减模型Δv米,平面差米',
  ...rows.map(p=>[p.key,['控制','检查','仅参考'][p.type],p.id,p.i,p.name,...[p.u,p.v,p.x,p.y,p.px,p.py,p.du,p.dv,p.err].map(n=>n.toFixed(3))].join(','))].join('\r\n');
save('residuals.csv','\ufeff'+csv);
const html=readFileSync(new URL('./viewer.html',import.meta.url),'utf8');
save('index.html',html.replace('PLAN_JPG',jpg.toString('base64')).replace('REGISTRATION_DATA',()=>JSON.stringify(data)));

// Local engineering coordinates X=u, Y=-v. World files refer to pixel centres.
save('plan.jpg',jpg);
const [left,top]=inverse([.5,.5]);
const f=scale**2;
save('plan.jgw',[a/f,b/f,b/f,-a/f,left,-top].map(v=>v.toFixed(12)).join('\n')+'\n');
const coords=r=>r.map(([u,v])=>u.toFixed(4)+' '+(-v).toFixed(4)).join(',');
const polygons=Object.entries(rings).filter(([id])=>id!=='kick').map(([id,r])=>
  [id,names[id],'"POLYGON (('+coords([...r,r[0]])+'))"'].join(','));
save('outlines.csv','\ufeffid,name,wkt\r\n'+polygons.join('\r\n'));
save('roads.csv','id,wkt\r\n'+paths.map((r,i)=>(i+1)+',"LINESTRING ('+coords(r)+')"').join('\r\n'));

// Withhold one control at a time. Evaluate the same nine checks every time.
const checks=rows.filter(p=>p.type===1);
const stability=['剔除控制点,位置,留出点误差米,检查点RMSE米,像素每米,旋转度'];
for(const omit of controls){
  const model=fit(controls.filter(p=>p!==omit));
  const error=p=>{
    const [u,v]=model.inverse([p.x,p.y]);
    return Math.hypot(u-p.u,v-p.v);
  };
  const rmse=Math.sqrt(sum(checks,p=>error(p)**2)/checks.length);
  stability.push([omit.key,omit.name,error(omit),rmse,model.scale,Math.atan2(model.b,model.a)*180/Math.PI]
    .map(x=>typeof x==='number'?x.toFixed(4):x).join(','));
}
save('sensitivity.csv','\ufeff'+stability.join('\r\n'));

// Compare homologous endpoints. Angles increase clockwise in the u,v frame.
const spans=['对象,起点,终点,模型长度米,图纸长度米,长度差米,方向差度,中点偏移u米,中点偏移v米'];
for(const [label,start,end] of [
  ['日新楼南缘','Q07','Q05'],['紫光楼对角线','Q01','Q02'],
  ['食堂西缘（参考）','R05','Q06'],['北侧老楼对角线（参考）','R03','R04'],
  ['足球场西缘（参考）','R14','R16'],['足球场东缘（参考）','R17','R15']
]){
  const [p,q]=[start,end].map(key=>rows.find(r=>r.key===key));
  if(p.id!==q.id)throw Error(label);
  const u=q.u-p.u,v=q.v-p.v,du=u+q.du-p.du,dv=v+q.dv-p.dv;
  const length=Math.hypot(u,v),plan=Math.hypot(du,dv);
  const angle=Math.atan2(u*dv-v*du,u*du+v*dv)*180/Math.PI;
  spans.push([label,start,end,...[length,plan,plan-length,angle,(p.du+q.du)/2,(p.dv+q.dv)/2]
    .map(x=>x.toFixed(3))].join(','));
}
save('spans.csv','\ufeff'+spans.join('\r\n'));
