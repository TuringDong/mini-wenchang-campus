import { gardenTools } from '../core/garden-tools.js';

export function buildSouthGate(tools){
  const {box,post,rail,sign,face}=gardenTools(tools,-116,134);
  const stone='#746960',silver='#c7cbc7',steel='#495457';
  box(-5.05,0,2.55,1.55,0,5.95,stone,true);
  box(4.06,-.4,1.45,2.45,0,6.15,stone,true);
  box(7.95,-.4,3.25,2.45,0,6.01,stone,true);
  box(5.56,-.44,1.53,1.95,0,5.12,'#69888a',true);
  for(let i=0;i<5;i++)box(5.56,.59,1.55,.12,1.17*i,1.17*i+.09,silver);
  box(5.56,-.4,1.55,2.46,5,5.35,stone);
  sign('曲靖市第一中学',7.73,3.42,.87,1.43,4.85,true,'#faf6ed');
  for(let i=0;i<6;i++){
    const h=4.97-i*.63;
    box(4.06,.86,.83,.1,h,h+.49,[silver,'#b7ccce','#c8a253','#55453c',silver,'#c39143'][i]);
    for(let j=-1;j<=1;j++)box(4.06,.92,.53,.02,h+.23+j*.075,h+.25+j*.075,steel);
  }
  // Pink leaves above an open book.
  for(const side of [-1,1]){
    face([[-5,4.1,.8],[-5+side*.62,4.24,.8],[-5+side*.51,4.64,.8],[-5,4.51,.8]],side<0?steel:silver);
  }
  rail([-5.27,4.39,.835],[-4.84,5.04,.835],.055,steel);
  for(const [x,y,dx,dy] of [[-5,4.94,-.45,.25],[-4.93,5,.2,.45],[-4.87,4.81,.51,.12]]){
    face([[x,y,.86],[x+dx*.5-dy*.24,y+dy*.5+dx*.24,.86],[x+dx,y+dy,.86],
      [x+dx*.5+dy*.24,y+dy*.5-dx*.24,.86]],'#ee80b0');
  }
  sign('QUJING NO.1',-5.02,3.92,.81,1.5,.29,false,'#fff6dd');
  box(-4.76,.82,.43,.05,2.12,2.42,'#274c8a');
  sign('21',-4.76,2.26,.86,.73,.32,false,'#ffffff');
  // Retract the lattice to leave the central walking route clear.
  for(let i=0;i<=7;i++){
    const x=-3.73+i*.16;
    post(x,0,.049,.11,1.89,silver);
    post(x,0,.079,.04,.21,steel);
    if(i<6)for(const s of [-1,1])rail([x,.25,s*.06],[x+.32,1.73,s*.06],.039,silver);
    if(i<6)rail([x,1.73,.11],[x+.32,.25,.11],.043,silver);
  }
  box(-3.17,0,1.23,.21,.05,.19,steel,true);
  for(const x of [2.64,3.26]){
    box(x,0,.16,1.17,0,1.22,silver,true);
    box(x,0,.18,1.2,1.22,1.31,steel);
    box(x+(x<3?.12:-.12),0,.14,.09,.37,1.03,'#ba3751');
  }
}
