import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { roomKit } from './kit.js';

const red='#aa3225', gold='#efb86d', base='#bba28b', teal='#2c5559';

// Simplified painted ceiling, not a scan of the original ornament.
function medallion(c){
  c.fillStyle='#293f61';c.fillRect(0,0,512,512);
  c.translate(256,256);
  for(const [size,color] of [[500,'#a84b31'],[471,'#e5b972'],[446,'#2d685d']]){
    c.fillStyle=color;c.fillRect(-size/2,-size/2,size,size);
  }
  for(const [r,color] of [[216,'#efcc7d'],[201,'#973929'],[193,'#353c68']]){
    c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fill();
  }
  c.strokeStyle='#dfaa51';c.lineWidth=11;
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4);
    c.beginPath();c.moveTo(0,24);c.bezierCurveTo(4,69,99,135,0,178);
    c.bezierCurveTo(-67,111,14,71,0,24);c.stroke();
    c.beginPath();c.arc(0,117,14,0,Math.PI*2);c.stroke();
    if(i%2===0){
      c.beginPath();c.arc(0,260,25,0,Math.PI*2);c.stroke();
    }
  }
}

// Inlay the artwork in the actual stone rather than placing an unlit rectangle
// in front of it. Only the front cap uses the inscribed half of the texture.
function engrave(stone,w,h,d,isCuan){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  c.fillStyle='white';c.fillRect(0,0,1024,1024);
  if(isCuan){
    c.font='bold 43px KaiTi,serif';c.textAlign='center';c.fillStyle='#171717';
    ['晉故振威將軍建寧太守爨府君之墓','君諱寶子字寶子建寧同樂人也','君少稟瓌偉之質長挺高邈之操','通曠清恪發自天然冰絜蕑靜'].forEach((line,i)=>{
      [...line].forEach((v,j)=>c.fillText(v,424-112*i,205+j*51));
    });
  }else{
    // The second stele only shows the published column structure.
    c.fillStyle='#525252';
    for(const [count,from,to] of [[11,68,576],[8,633,974]]){
      for(let i=0;i<count;i++){
        const x=43+i*(512-86)/(count-1);
        for(let row=from;row<to;row+=6)
          c.fillRect(x-12+Math.sin(row+i)*5,row,13+10*Math.cos(i+row*.73),3);
      }
    }
  }
  const image=c.getImageData(0,0,1024,1024);
  const map=stone.material.map, grain=map.image;
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
    const i=(y*1024+x)*4;
    const value=grain.data[((y%grain.height)*grain.width+x%grain.width)*4]*image.data[i]/255;
    image.data[i]=image.data[i+1]=image.data[i+2]=value;
  }
  c.putImageData(image,0,0);
  const carving=new THREE.CanvasTexture(canvas);
  carving.anisotropy=4;
  stone.material.map=stone.material.bumpMap=carving;
  stone.material.bumpScale=.0048;
  map.dispose();
  const {position,normal,uv}=stone.geometry.attributes;
  for(let i=0;i<position.count;i++){
    const u=Math.abs(normal.getX(i))>.5?position.getZ(i)/d:position.getX(i)/w+.5;
    uv.setXY(i,(normal.getZ(i)>.99?0:.5)+.001+.498*u,position.getY(i)/h);
  }
}

function stele(kit,isCuan){
  const {scene,box,block,contact,surface}=kit;
  const [w,h,d]=isCuan?[.68,1.83,.21]:[.58,1.25,.61];
  const y=.51, top=y+h+.38;
  box('limestone',0,.16,0,1.51,.32,1.23,base);
  box('limestone',0,.36,0,1.42,.08,1.17,'#907565');
  box('limestone',0,.45,0,1.56,.1,1.3,'#ceb89b');
  contact(0,0,0,2.32,2.02);
  block(0,0,1.56,1.3);
  const shape=new THREE.Shape();
  shape.moveTo(-w/2,0);shape.lineTo(w/2,0);
  if(isCuan)shape.absarc(0,h-w/2,w/2,0,Math.PI,false);
  else {shape.lineTo(w/2,h);shape.lineTo(-w/2,h);}
  shape.closePath();
  const stone=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),
    surface('basalt'));
  stone.name=isCuan?'爨宝子碑':'段氏与三十七部会盟碑';
  stone.material.color.set(isCuan?'#646966':'#6b706a');
  stone.castShadow=stone.receiveShadow=true;
  stone.position.set(0,y,-d/2);scene.add(stone);
  if(typeof document!=='undefined')engrave(stone,w,h,d,isCuan);

  const glass=new THREE.Mesh(new THREE.BoxGeometry(1.36,top-y,1.04),surface('glass'));
  glass.material.color.set('#aac5c6');
  glass.position.y=(top+y)/2;scene.add(glass);
  for(const s of [-1,1]){
    for(const t of [-1,1])box('steel',s*.68,(y+top)/2,t*.52,.049,top-y,.049,'#acb2a5');
    box('brass',s*.43,y+h*.42,0,.052,h*.84,.062,gold);
  }
  for(const level of [y,top])box('steel',0,level,0,1.43,.067,1.11,'#c1c0b3');
  contact(0,y+.034,0,w+.5,d+.5);
}

function column({box,cylinder,block,contact},x,z){
  contact(x,0,z,1.18,1.18);
  cylinder('limestone',x,.15,z,.58,.3,base);
  cylinder('limestone',x,.31,z,.49,.09,'#c7ad96');
  cylinder('lacquer',x,2.03,z,.36,3.4,red);
  cylinder('lacquer',x,3.58,z,.42,.27,teal);
  for(const y of [3.47,3.65])cylinder('brass',x,y,z,.43,.032,gold);
  box('lacquer',x,3.77,z,.51,.15,.51,'#7b3124');
  block(x,z,.55,.55);
}

function garden(c,w,h){
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#a5d3f2');sky.addColorStop(.43,'#fffcec');
  sky.addColorStop(.64,'#abbb84');sky.addColorStop(1,'#c5b896');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  let seed=275;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  function foliage(cx,cy,rx,ry,palette){
    for(let i=0;i<220;i++){
      const angle=rnd()*2*Math.PI, r=Math.sqrt(rnd());
      const x=(cx+r*rx*Math.cos(angle)+w)%w,y=cy+r*ry*Math.sin(angle);
      const color=Math.floor(THREE.MathUtils.clamp(.5+(cy-y)/ry*.26+(rnd()-.5)*.57,0,.99)*palette.length);
      c.fillStyle=palette[color];
      c.beginPath();c.ellipse(x,y,6+rnd()*14,3+rnd()*9,rnd()*3,0,2*Math.PI);c.fill();
    }
  }
  for(let i=0;i<46;i++){
    const x=(i+rnd())*w/46;
    foliage(x,290,80,46,['#7b9977','#9db88e','#c0cc95']);
    c.fillStyle='#615944';c.fillRect(x,120,6+rnd()*12,241);
    foliage(x,144+rnd()*53,70+rnd()*64,80+rnd()*46,['#385238','#587e4e','#88a963','#acc576']);
  }
  for(let i=0;i<42;i++)
    foliage(rnd()*w,342+rnd()*16,74,22+rnd()*36,['#324731','#45643a','#70924b','#a6ba62']);
  // Soft focus on the distant garden, continuous across the panorama seam.
  c.filter='blur(3px)';c.drawImage(c.canvas,0,-6,w,h+12);c.filter='none';
  c.fillStyle='#fff6dc27';c.fillRect(0,0,w,h);
}

export function museumRoom(pavilion=false){
  const kit=roomKit(8,7.2,pavilion?{
    key:[0xffedcd,2.5],direction:[-11,9,5],sky:0xdceeff,groundLight:0xd5c3a8,
    fill:1.26,reflection:[0,1.56,.78]
  }:{
    key:[0xffecdf,1.21],direction:[-6,13,6],sky:0xf2ebdf,groundLight:0xe4c7b6,
    fill:.78,reflection:[0,1.56,.78]
  });
  const {box,shell,lamp,cylinder,panel,block,finish,lightAt}=kit;
  if(!pavilion){
    for(const s of [-1,1])lightAt(s*2.19,2.75,-.35,0xffce93,7.7,5.2);
    lightAt(-.82,2.58,1.64,0xfff5e8,6.8,4.2);
    lightAt(.25,2.56,-1.87,0xffe0b9,6.4,5.1);
  }
  shell('slate',0,-.066,0,8.06,.09,7.26,'#423c38');
  for(let i=0;i<10;i++)for(let j=0;j<9;j++){
    shell('paving',i*.8-3.6,-.05,j*.8-3.2,.794,.1,.794,
      ['#847871','#938681','#97887e','#887b73'][(i*7+j*3+i*j)%4]);
  }
  shell('paint',0,4.35,0,8.2,.18,7.4,teal);
  panel(0,4.25,0,8,7.2,medallion,{pitch:Math.PI/2,repeat:[10,9]});
  for(const sign of [-1,1]){
    shell('paint',0,4,sign*1.99,8,.49,.44,teal);
    panel(0,4,sign*1.99+.23,8,.48,medallion,{repeat:[16,1]});
    shell('paint',sign*2,4,0,.48,.5,7.2,teal);
    if(pavilion)for(const z of [-2,2])column(kit,sign*2,z);
    for(let i=-3;i<=3;i++)box('brass',i,4,sign*2.23,.78,.045,.05,gold);
  }
  if(pavilion){
    // The open pavilion is presented in isolation with a painted garden backdrop.
    panel(0,2,0,14.4,9,garden,{panorama:true,size:[3072,576],finish:'light'});
    shell('slate',0,-.17,0,16,.14,16,'#a6a593');
    for(const sign of [-1,1]){
      for(const y of [.13,.34,.54])box('lacquer',sign*3.8,y,0,.12,.085,7,red);
      for(let i=-8;i<=8;i++)box('lacquer',sign*3.8,.33,i*.41,.08,.56,.08,red);
      block(sign*3.8,0,.13,7);
    }
  }else{
    for(const sign of [-1,1]){
      shell('vermilion',0,2.12,sign*3.67,8.04,4.36,.14,'#782620');
      shell('vermilion',sign*4.07,2.12,0,.14,4.36,7.2,'#852d23');
      for(const x of [-3.68,-1.14,1.14,3.68])column(kit,x,sign*3.28);
      for(const x of [-2.48,2.48]){
        lamp(x,1.91,sign*3.57,.62,1.42,.04,'#ffe6bf');
        for(let j=-4;j<=4;j++)box('lacquer',x+j*.07,1.91,sign*3.53,.028,1.43,.04,red);
        for(let j=-6;j<=6;j++)box('lacquer',x,1.91+j*.11,sign*3.5,.63,.026,.04,red);
      }
      cylinder('brass',sign*1.35,3.68,0,.027,1.07,gold);
      for(const side of [-1,1]){
        cylinder('lacquer',sign*1.35,3.23+.175*side,0,.27,.1,'#a23d21');
        cylinder('brass',sign*1.35,3.23+.132*side,0,.275,.016,gold);
      }
      cylinder('light',sign*1.35,3.23,0,.253,.26,'#ffd381');
    }
    const lines=['晋故振威将军建宁太守爨府君之墓','通旷清恪发自天然','山岳吐精海诞琼英','君讳宝子字宝子建宁同乐人也'];
    function scroll(x,z,yaw,i){
      panel(x,1.76,z,.63,2.22,(c,w,h)=>{
        c.fillStyle='#ae8358';c.fillRect(0,0,w,h);
        c.fillStyle='#efd8ae';c.fillRect(9,10,w-18,h-20);
        c.fillStyle='#37221b';c.font='46px KaiTi,serif';c.textAlign='center';
        [...lines[i]].forEach((v,j)=>c.fillText(v,w/2,88+j*55));
        c.fillStyle='#992d22';c.fillRect(62,903,32,32);
      },{yaw,size:[288,996],finish:'paper'});
    }
    [-3.17,-1.79,1.79,3.17].forEach((x,i)=>scroll(x,-3.54,0,i));
    for(const s of [-1,1])[-2.42,-.82,.82,2.42].forEach((z,i)=>scroll(s*3.95,z,-s*Math.PI/2,i));
    box('lacquer',0,1.44,3.55,1.82,2.88,.08,'#522322');
    box('lacquer',0,1.44,3.49,.05,2.88,.05,red);
  }
  stele(kit,!pavilion);
  return finish([
    {name:'正面',x:0,z:3.17,yaw:0,pitch:pavilion?.04:-.12},
    {name:'近看',x:-.48,z:1.52,yaw:-.3,pitch:.24},
    {name:'侧面',x:2.93,z:.74,yaw:1.31,pitch:.02},
    {name:'仰视',x:0,z:2.95,yaw:0,pitch:-.72}
  ]);
}
