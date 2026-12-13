import * as THREE from '../../../../../vendor/three/build/three.module.js';
import {space,windowBay,table,white,steel,wood} from './room-shell.js';

function student(r,x,z,i){
  const {box,contact}=r, frame='#c2c8c9', plastic='#b5bfcc', black='#252c35', blue='#166bc2';
  box('enamel',x,.765,z,.66,.042,.456,plastic);
  box('steel',x,.786,z-.18,.42,.004,.013,'#727e89');
  box('slate',x,.66,z-.178,.59,.16,.025,black);
  box('enamel',x,.58,z,.606,.028,.39,plastic);
  box('slate',x,.596,z,.56,.009,.39,black);
  for(const s of [-1,1]){
    box('enamel',x+s*.293,.663,z,.03,.168,.39,plastic);
    box('steel',x+s*.248,.546,z,.038,.044,.34,frame);
    for(const [offset,b] of [[0,.248],[.418,.164]]){
      const a=x+s*b,v=z+offset,h=offset?.424:.54;
      box('enamel',a,.035,v,.047,.053,.416,frame);
      for(const t of [-1,1])box('slate',a,.034,v+t*.191,.051,.065,.053,black);
      box('enamel',a,.187,v,.04,.28,.048,frame);
      box('slate',a,.327,v,.043,.019,.05,black);
      box('steel',a,(h+.33)/2,v,.033,h-.33,.036,frame);
    }
    for(const y of [.22,.341])box('steel',x,y,z-.045+s*.086,.49,.012,.012,frame);
    box('enamel',x+s*.171,.404,z+.431,.028,.037,.367,frame);
    box('enamel',x+s*.171,.594,z+.624,.026,.395,.032,frame,0,.15);
  }
  for(let j=-4;j<=4;j++){
    box('steel',x+j*.051,.22,z-.045,.008,.009,.17,frame);
    box('steel',x+j*.051,.28,z-.131,.008,.12,.008,frame);
  }
  for(let j=-3;j<=3;j++)box('enamel',x,.442+.002*j*j,z+.422+j*.049,.408,.037,.047,blue,0,-j*.075);
  for(let j=0;j<4;j++)for(const s of [-1,1]){
    const y=.635+j*.058;
    box('enamel',x+s*.115,y,z+.609+j*.009,.18,.056,.038,blue,0,.15);
    box('enamel',x+s*.014,y+.021,z+.613+j*.009,.031,.014,.038,blue,0,.15);
  }
  contact(x,0,z+.19,.87,1.07);
  for(let j=0;j<(i%4===0?0:1+Math.abs(i%3));j++){
    const a=x+(i%2?.127:-.1),y=.805+j*.044;
    box('paper',a,y,z,.273,.038,.195,white,.11-j*.1);
    box('paint',a,y+.022,z,.28,.006,.2,['#61899c','#a85c55','#88a88b'][j],.11-j*.1);
  }
  r.block(x,z+.19,.66,.86);
}
function front(r,z,rixin){
  const {box,shell,block,panel}=r;
  if(rixin)for(let j=0;j<86;j++)shell('enamel',0,.02+j*.04,z+.012,7.99,.037,.02,'#e6e2d7');
  box('steel',0,1.7,z+.08,4.86,1.54,.09,'#afb2ac');
  for(const s of [-1,1])box('slate',s*1.84,1.7,z+.15,1.1,1.4,.06,'#205447');
  box('slate',0,1.7,z+.16,2.48,1.41,.07,'#212c34');
  box('enamel',0,.94,z+.21,4.8,.04,.14,white);
  box('lacquer',0,2.89,z+.08,.8,.53,.04,'#be2625');
  panel(0,2.89,z+.104,.8,.53,(ctx,w,h)=>{
    ctx.fillStyle='#c02c24';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffdb56';
    for(const [x,y,size] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
      ctx.beginPath();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5-Math.PI/2,b=i%2?size*.39:size;
        ctx.lineTo((x+Math.cos(a)*b)*w/30,(y+Math.sin(a)*b)*h/20);
      }
      ctx.fill();
    }
  });
  if(rixin)for(const s of [-1,1])panel(s*1.64,2.86,z+.068,2.04,.38,(ctx,w,h)=>{
    ctx.fillStyle='#e6e2d7';ctx.fillRect(0,0,w,h);ctx.font='bold 80px sans-serif';ctx.fillStyle='#22407e';
    ctx.fillText(s<0?'知 行 合 一':'止 于 至 善',36,92);
  },{size:[512,128]});
  box('oak',-.52,.51,z+.99,1.13,1.02,.58,wood);
  box('walnut',-.52,1.05,z+.99,1.24,.06,.68,'#96673e');
  block(-.52,z+.99,1.27,.72);block(0,z+.1,4.9,.26);
}

function corridorDoors(r,rixin){
  const trim=rixin?'#a3372b':steel;
  for(const end of [-1,1]){
    const z=end*3.91;
    r.shell('enamel',3.933,1.105,z,.062,2.21,1.04,white);
    for(const edge of [-1,1])
      r.shell('enamel',3.9,1.12,z+edge*.536,.104,2.24,.066,trim);
    r.shell('enamel',3.9,2.225,z,.104,.066,1.14,trim);
    r.shell('steel',3.889,1.56,z,.034,.56,.38,trim);
    r.shell('slate',3.869,1.56,z,.012,.51,.33,'#50636b');
    r.box('brass',3.85,.98,z-end*.38,.106,.134,.052,'#c99a52');
    r.box('brass',3.792,.99,z-end*.31,.035,.034,.164,'#d4b578');
    r.block(3.92,z,.16,1.14);
  }
}

// White wall brackets and dark, rounded camera heads from the classroom photo.
function wallCameras(r){
  const sphere=new THREE.SphereGeometry(1,24,16);
  const lens=r.surface('enamel').clone();
  lens.color.set('#142334');
  lens.roughness=.19;
  for(const [x,y,side,yaw] of [[-.56,2.59,1,.09],[.56,2.59,1,-.09],
    [-3.41,2.94,1,.58],[0,2.66,-1,Math.PI]]){
    const z=side*(-5+.232);
    r.box('enamel',x,y+.057,side*-4.935,.141,.169,.077,white);
    r.box('enamel',x,y+.101,side*-4.84,.095,.046,.177,white);
    r.cylinder('enamel',x,y+.06,z,.19,.068,white);
    for(const s of [-1,1])
      r.box('enamel',x+s*.083*Math.cos(yaw),y,z-s*.083*Math.sin(yaw),.033,.122,.112,white,yaw);
    const head=new THREE.Mesh(sphere,lens);
    head.name='壁挂监控';
    head.scale.set(.078,.078,.086);
    head.rotation.set(.29,yaw,0,'YXZ');
    head.position.set(x,y-.013,z);
    head.castShadow=head.receiveShadow=true;
    r.scene.add(head);
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    r.box('slate',x+dx*.079,y-.037,z+dz*.079,.082,.075,.024,'#080f17',yaw,.29);
    r.box('steel',x+dx*.092,y-.041,z+dz*.092,.041,.04,.006,'#467286',yaw,.29);
  }
}
export function activityRoom(){
  const r=space(8,9,'#dbe7bd');
  const {box,shell,cylinder,block}=r;
  for(const z of [-1.36,1.36])windowBay(r,-4,z,2.68);
  const red='#763938';
  shell('walnut',3.95,1.15,0,.08,2.3,1.64,red);
  for(const s of [-1,1]){
    shell('walnut',3.88,1.48,s*.85,.13,2.96,.09,red);
    shell('walnut',3.88,2.61+s*.315,0,.13,.072,1.7,red);
    box('brass',3.85,1,s*.12,.09,.22,.04,'#c3975d');
    for(let j=-2;j<=2;j++)shell('walnut',3.87,2.61,.27*j,.04,.65,.028,red,0,s*.41);
  }
  r.lamp(3.95,2.61,0,.025,.63,1.63,'#fffaed');
  // Older spare desks against the back wall, with inverted stools on top.
  for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    const x=1.64+.76*j,z=2.77+.57*k;
    table(r,x,z,.71,.5,wood);
    if(j===0&&k===0)continue;
    const a=x+.035*(k-1);
    box('oak',a,.812,z,.38,.049,.34,wood);
    for(const s of [-1,1])for(const t of [-1,1])
      box('enamel',a+s*.14,1.04,z+t*.12,.029,.43,.029,steel);
  }
  block(2.4,3.34,2.26,1.68);
  for(const s of [-1,1]){
    const x=s*1.07;
    box('steel',x,1.71,-4.42,1.32,1.33,.07,steel);
    shell('mirror',x,1.71,-4.37,1.25,1.25,.035,'#d7eeff');
    const dx=x+s*.77;
    box('enamel',dx,1.45,-4.36,.18,.37,.12,steel);
    cylinder('enamel',dx,1.37,-4.22,.074,.25,white);
    box('enamel',dx,1.54,-4.22,.27,.14,.15,white);
    box('slate',dx-s*.17,1.54,-4.22,.09,.08,.11,steel);
    for(let i=0;i<53;i++){
      const t=i/52;
      cylinder('slate',dx+s*.2*Math.sin(t*Math.PI/2),1.25-.18*Math.sin(t*Math.PI)-.26*t,-4.22-.037*Math.sin(t*Math.PI),.017,.021,steel);
    }
  }

  return r.finish([{name:'门口',x:3.41,z:.05,yaw:1.57,pitch:.08},
    {name:'双镜吹发区',x:0,z:-1.48,yaw:0,pitch:.02},
    {name:'桌椅角',x:-.73,z:1.04,yaw:-2.24,pitch:.2}]);
}

export function classroom(rixin){
  const r=space(8,10);
  front(r,-5,rixin);
  corridorDoors(r,rixin);
  wallCameras(r);
  for(const s of [-1,1]){
    r.shell('porcelain',s*3.98,.51,0,.035,1.02,10,rixin?'#e7e7df':'#c8aa85');
    for(const z of [-3.25,0,3.25])windowBay(r,s*4,z,2.84,s===1);
  }
  r.shell('slate',0,1.67,4.94,4.6,1.38,.09,'#255547');
  for(let j=0;j<6;j++)for(const x of [-3.33,-2.64,-1.34,-.65,.65,1.34,2.64,3.33])
    student(r,x,-2.41+j*1.03,j+Math.round(x*8));
  return r.finish([{name:'后排看讲台',x:0,z:4.55,yaw:0,pitch:.105},
    {name:'靠窗过道',x:-1.99,z:2.85,yaw:-.26,pitch:.08},
    {name:'课桌近景',x:-1.99,z:1.36,yaw:-.53,pitch:.59},
    {name:'前后门',x:-1.99,z:.12,yaw:-1.57,pitch:.015},
    {name:'讲台看全班',x:1.3,z:-4.25,yaw:2.90,pitch:.14}]);
}
