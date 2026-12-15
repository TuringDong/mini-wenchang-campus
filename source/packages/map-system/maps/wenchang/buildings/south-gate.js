import { gardenTools } from '../core/garden-tools.js';

export function buildSouthGate(tools){
  const {box,post,rail,sign,face}=gardenTools(tools,-116,134);
  const stone='#514d4e',silver='#c7cbc7',steel='#363539';
  // Stone slabs, plaque pier, two recessed glazed bays and outer return.
  for(const [x,z,w,d,h] of [[-5.05,0,2.55,1.55,5.95],[4.06,-.4,1.45,2.45,6.15],
    [7.53,-.4,2.3,2.45,6.01],[10.94,-.4,1.38,2.45,5.99]]){
    box(x,z,w,d,0,h,stone,true);
    const front=z+d/2;
    for(let i=1;i<10;i++)box(x,front+.009,w,.016,i*.6,i*.6+.027,steel);
    box(x,front+.01,.021,.018,0,h,'#433f40');
  }
  for(const x of [5.58,9.47]){
    box(x,-.44,1.54,1.95,0,5.12,x<7?'#455557':'#355269',true);
    for(let i=1;i<=4;i++)box(x,.59,1.56,.12,1.17*i,1.17*i+.066,silver);
    for(const dx of [-.74,.74])box(x+dx,.58,.055,.1,0,5.12,silver);
    box(x,-.4,1.56,2.46,5,5.35,stone);
  }
  sign('曲靖市第一中学',7.53,3.63,.88,1.04,4.24,true,'#eddbbb');
  for(let i=0;i<6;i++){
    const h=5.12-i*.65;
    box(4.06,.86,.83,.1,h,h+.49,['#699dcc','#568bbc','#c09539','#d3b057','#beb690','#c39143'][i]);
    for(let j=-1;j<=1;j++)box(4.06,.92,.53,.02,h+.23+j*.075,h+.25+j*.075,steel);
  }
  // Pink leaves above an open book.
  for(const side of [-1,1]){
    face([[-5,4.1,.82],[-5+side*.62,4.24,.82],[-5+side*.51,4.64,.82],[-5,4.51,.82]],side<0?steel:silver);
  }
  rail([-5.27,4.39,.835],[-4.84,5.04,.835],.055,steel);
  for(const [x,y,dx,dy] of [[-5,4.94,-.45,.25],[-4.93,5,.2,.45],[-4.87,4.81,.51,.12]]){
    face([[x,y,.86],[x+dx*.5-dy*.24,y+dy*.5+dx*.24,.86],[x+dx,y+dy,.86],
      [x+dx*.5+dy*.24,y+dy*.5-dx*.24,.86]],'#ee80b0');
  }
  sign('QUJING NO.1',-5.02,3.92,.84,1.5,.29,false,'#fff6dd');
  box(-4.76,.82,.43,.05,2.12,2.42,'#274c8a');
  sign('21',-4.76,2.26,.87,1.19,.43,false,'#ffffff');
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
