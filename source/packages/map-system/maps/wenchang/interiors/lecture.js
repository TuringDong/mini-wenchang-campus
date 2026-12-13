import { roomKit } from './kit.js';
import { ceilingSpill } from './materials.js';

// NUDT's 2024 visit shows the room from both ends. Dimensions and the number
// of hidden seats are visual approximations, not a seating or floor plan.
export function lectureRoom(){
  const {box,shell,lamp,panel,block,finish,lightAt,contact,surface}=roomKit(10,15,{
    key:[0xfff6e7,2.25],direction:[12,10,4],sky:0xe4f1ff,groundLight:0xffdcc5,
    fill:.87,reflection:[0,2.1,-4.35]
  });
  for(const z of [-5.25,-.8,4.25])lightAt(-1.15,3.48,z,0xffe6c9,9,7);
  for(const z of [-2.34,4.78])lightAt(3.6,3.3,z,0xd2ebff,8,6.7);
  const oak='#d3a976', walnut='#644031', wood='#925e41', blue='#426fa3';
  const stone='#d8c8b0', trim='#46403c', ivory='#f2eadd';
  const pitch=1.06, start=-3.35, rows=9, rise=.16;
  const height=z=>Math.min(rows-1,Math.max(0,Math.floor((z-start)/pitch)))*rise;
  const stage=(x,z)=>Math.abs(x)<2.96 && z< -6.12;
  const ground=(x,z)=>stage(x,z)?.16:height(z);

  shell('porcelain',0,-.1,0,10,.2,15,stone);
  shell('oak',0,2.5,-7.58,10,5,.16,oak);
  shell('oak',0,2.5,7.58,10,5,.16,oak);
  for(const side of [-1,1]){
    shell('plaster',side*5.08,2.5,0,.16,5,15,ivory);
    box('enamel',0,.075,side*7.47,10,.15,.05,trim);
    for(const z of [-5.05,-1.1,2.85,6.8]){
      box('oak',side*4.88,2.38,z,.25,4.76,.51,oak);
      block(side*4.88,z,.25,.51);
    }
  }
  // Narrow horizontal wood slats on the screen wall and columns.
  for(let i=0;i<89;i++){
    const y=.035+i*.052;
    shell('oak',0,y,-7.49,10,.008,.012,'#b67c3c');
    for(const z of [-5.05,-1.1,2.85,6.8])for(const side of [-1,1])
      shell('oak',side*4.75,y,z,.012,.009,.51,'#a36838');
  }
  for(let i=0;i<4;i++){
    const z=-6.25+i*3.91, sill=.73+i*.32;
    const h=4.08-sill;
    panel(4.951,sill+h/2,z,2.94,h,(c,w,h)=>{
      const gradient=c.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#b4d9f0');gradient.addColorStop(.52,'#f5fbff');
      gradient.addColorStop(1,'#c0d4cb');
      c.fillStyle=gradient;c.fillRect(0,0,w,h);
    },{yaw:-Math.PI/2,finish:'light',size:[8,256]});
    for(let k=-8;k<=8;k++)box('enamel',4.92,sill+h/2,z+k*.18,.04,h,.016,'#74838c');
    for(const t of [-1.47,-.48,.48,1.47])box('enamel',4.89,sill+h/2,z+t,.1,h,.065,ivory);
    for(const y of [sill,sill+.6,3.42,4.08])box('enamel',4.89,y,z,.1,.074,3,ivory);
    for(const sign of [-1,1])for(let k=0;k<9;k++)
      box('curtain',4.74+.045*Math.cos(k*2),2.29+i*.16,z+sign*(1.14+k*.055),
        .12,4.05-i*.32,.068,['#435973','#6a89a4','#597693'][k%3]);
    block(4.85,z,.35,3.25);
  }
  shell('plaster',0,4.88,0,10,.16,15,'#e2caa9');
  for(const side of [-1,1])shell('plaster',side*4.46,4.6,0,1.08,.4,15,ivory);
  const panelDepth=1.46;
  ceilingSpill(surface('ceiling'),panelDepth);
  for(let i=0;i<8;i++){
    const z=-6.68+i*1.86;
    shell('ceiling',0,4.66,z,7.84,.28,panelDepth,ivory);
    for(const s of [-1,1]){
      lamp(0,4.61,z+s*.755,7.84,.065,.06,'#ffe4a1');
      for(const x of [1.25,3.17,4.41])
        lamp(s*x,x>4?4.39:4.51,z,.114,.023,.114,'#fffae9');
    }
  }
  shell('porcelain',0,.08,-6.81,5.92,.16,1.38,stone);
  box('enamel',0,.16,-6.16,5.92,.014,.08,trim);
  box('enamel',0,2.62,-7.4,4.28,2.43,.16,'#262932');
  panel(0,2.62,-7.31,4.12,2.28,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#12345e');g.addColorStop(1,'#387ea3');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.strokeStyle='#87cedd';c.lineWidth=2;
    for(let i=0;i<15;i++){
      c.beginPath();c.arc(w*.94,h*1.08,185+i*15,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#f9d190';c.fillRect(86,150,78,6);
    c.font='bold 68px Microsoft YaHei';c.fillStyle='#fff';
    c.fillText('曲靖市第一中学',80,267);
    c.font='32px Microsoft YaHei';c.fillText('文 昌 校 区',86,346);
  },{size:[1024,560],finish:'light'});
  for(const x of [-3.56,3.56]){
    box('enamel',x,3.83,-7.28,.38,.68,.35,'#232329');
    box('slate',x,3.79,-7.09,.33,.46,.04,'#353539');
  }
  // Left doorway and portable board, lectern and console on the window side.
  box('walnut',-4.31,1.18,-7.43,1.15,2.36,.11,'#805638');
  box('oak',-4.31,1.15,-7.35,1,2.3,.07,'#bb8653');
  box('steel',-4.6,1,-7.26,.17,.05,.12,'#dccab5');
  box('steel',-4.66,1.46,-4.85,.1,1.41,2.24,'#c3c3bd');
  box('slate',-4.59,1.46,-4.85,.05,1.33,2.16,'#253234');
  for(const z of [-5.7,-4]){
    box('enamel',-4.66,.39,z,.07,.78,.06,trim);
    box('enamel',-4.66,.05,z,.59,.1,.08,trim);
  }
  contact(-4.67,0,-4.85,.8,3);
  contact(3.31,0,-5.75,1.35,1.06);
  contact(3.96,0,-6.98,2.38,1.35);
  block(-4.67,-4.85,.62,2.24);
  box('walnut',3.31,.52,-5.75,.65,1.04,.48,walnut);
  box('walnut',3.31,.97,-5.75,.86,.24,.66,wood);
  box('walnut',3.31,.05,-5.75,.78,.1,.62,walnut);
  box('enamel',3.46,1.26,-5.75,.025,.37,.025,trim,0,.36);
  box('enamel',3.46,1.44,-5.68,.052,.054,.075,trim);
  box('walnut',3.96,.4,-6.98,1.66,.8,.78,walnut);
  block(3.31,-5.75,.86,.66);block(3.96,-6.98,1.66,.78);

  for(let i=0;i<rows;i++){
    const z=start+i*pitch, y=i*rise;
    if(i){
      const end=i===rows-1?7.5:z+pitch;
      shell('porcelain',0,y/2,(z+end)/2,10,y,end-z,i%2?stone:'#deceb7');
      box('enamel',0,y+.003,z+.038,10,.009,.078,trim);
    }
    for(const [cx,n] of [[-3.47,3],[0,6],[3.47,3]]){
      const w=n*.62;
      block(cx,z+.53,w,.91);
      shell('slate',cx,y+.012,z+.54,w,.02,.8,'#8c7562');
      contact(cx,y+.022,z+.57,w*1.36,1.26);
      if(!i){
        box('walnut',cx,.39,z+.13,w,.78,.34,walnut);
        box('walnut',cx,.79,z+.13,w+.04,.05,.49,wood);
      }
      for(let j=0;j<n;j++){
        const x=cx+(j-(n-1)/2)*.62;
        box('enamel',x,y+.23,z+.64,.11,.45,.22,trim);
        box('upholstery',x,y+.44,z+.63,.56,.14,.47,blue);
        box('upholstery',x,y+.727,z+.88,.55,.68,.145,blue,0,.11);
        box('walnut',x,y+.76,z+.95,.50,.53,.055,wood,0,.11);
        box('enamel',x-.291,y+.52,z+.64,.055,.33,.5,trim);
        box('walnut',x-.291,y+.69,z+.64,.063,.04,.52,walnut);
        if(i){
          box('walnut',x,y+.74,z+.19,.52,.045,.29,wood);
          for(const dx of [-.19,.19])box('enamel',x+dx,y+.675,z,.03,.092,.25,trim);
        }
        if(!i||((i*5+j)%7===1)){
          box('paper',x,y+(i?.77:.823),z+.16,.21,.012,.263,'#fff8dd',j*.13);
          box('enamel',x+.05,y+(i?.784:.836),z+.16,.012,.012,.145,'#35426a',.5);
        }
      }
    }
  }
  return finish([
    {name:'后排',x:-2.2,z:6.69,yaw:0,pitch:.13},
    {name:'讲台',x:-2.2,z:-6.76,yaw:Math.PI+.24,pitch:-.04},
    {name:'前排',x:-2.2,z:-3.57,yaw:-.53,pitch:-.18}
  ],ground);
}
