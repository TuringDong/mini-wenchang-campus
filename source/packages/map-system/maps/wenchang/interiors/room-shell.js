import {roomKit} from './kit.js';

export const white='#f8f6eb', steel='#526468', blue='#4280a7', wood='#cc9963';
export function space(w,d,wall=white,h=3.6){
  const r=roomKit(w,d,{key:[0xfff3df,2.1],direction:[-12,9,3],sky:0xe3f2ff,
    groundLight:0xffe0c4,fill:1.13,reflection:[0,1.6,.4]});
  const {shell,lamp,lightAt}=r;
  shell('plaster',0,h/2,-d/2-.08,w,h,.16,wall);
  shell('plaster',0,h/2,d/2+.08,w,h,.16,wall);
  for(const s of [-1,1])shell('plaster',s*(w/2+.08),h/2,0,.16,h,d,wall);
  shell('ceiling',0,h+.06,0,w,.12,d,white);
  shell('slate',0,-.07,0,w,.1,d,'#949893');
  for(let x=.5;x<w;x++)for(let z=.5;z<d;z++)
    shell('porcelain',x-w/2,-.012,z-d/2,.992,.024,.992,'#dfded4');
  for(let z=1.5;z<d;z+=3){
    shell('ceiling',0,h-.11,z-d/2,w,.22,.27,white);
    if(w<20)lightAt(0,h-.55,z-d/2,0xfff7ed,8,6);
    for(let x=w/2-Math.floor((w/2-1)/2.6)*2.6;x<w-.95;x+=2.6){
      for(const s of [-1,1])shell('steel',x-w/2,h-.24,z-d/2+s*.58,.014,.48,.014,steel);
      shell('enamel',x-w/2,h-.49,z-d/2,.29,.055,1.52,white);
      lamp(x-w/2,h-.526,z-d/2,.245,.02,1.46,'#fffcef');
    }
  }
  return r;
}
export function windowBay(r,x,z,w,high=false){
  const {shell,lamp}=r, sign=Math.sign(x),y=high?2.63:1.93,h=high?.63:1.94;
  lamp(x-sign*.025,y,z,.035,h,w,high?'#e4e7db':'#d8edff');
  for(const u of [-.5,0,.5])shell('enamel',x-sign*.06,y,z+w*u,.09,h,.052,white);
  for(const u of [-.5,.24,.5])shell('enamel',x-sign*.06,y+h*u,z,.09,.06,w,white);
  shell('limestone',x-sign*.11,y-h/2-.05,z,.22,.09,w+.16,'#dddbd0');
  if(!high)for(const side of [-1,1])for(let j=0;j<6;j++)
    shell('curtain',x-sign*(.16+.045*(j%2)),1.91,z+side*(w/2-j*.056),.10,2.34,.072,j%2?'#829faf':'#668998');
}
export function table(r,x,z,w,d,tone){
  r.box('walnut',x,.76,z,w,.055,d,tone);
  for(const s of [-1,1])for(const t of [-1,1])
    r.box('enamel',x+s*(w/2-.055),.37,z+t*(d/2-.05),.036,.74,.036,steel);
  r.contact(x,0,z,w+.35,d+.31);
}
