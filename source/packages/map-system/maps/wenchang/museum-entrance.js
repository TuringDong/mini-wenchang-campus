import * as THREE from '../../../../vendor/three/build/three.module.js';

// The surveyed north hall starts at (-65, 86). The garden extends south.
const angle=.46-Math.PI/2;
const c=Math.cos(angle),s=Math.sin(angle);
const origin=[-4.122524707338158,-159.35529716095573]; // survey (-65,85)
const terrace=.65;
const stairRun=2.75;
export const museumCamera=[-angle,.14,13.7];
export function museumPoint(x,z){
  return [origin[0]+c*x-s*z,origin[1]+s*x+c*z];
}
export function toMuseum(x,z){
  const a=x-origin[0],b=z-origin[1];
  return [c*a+s*b,-s*a+c*b];
}
export function museumGroundOffset(x,z){
  const [u,v]=toMuseum(x,z);
  if(v < -14.7 || v > stairRun || Math.abs(u)>11.4)return 0;
  if(v<=.64)return terrace;
  if(Math.abs(u)>8.3)return 0;
  return terrace*(stairRun-v)/(stairRun-.64);
}

export function buildMuseumEntrance(root,baseY,footprints){
  const section=new THREE.Group();
  section.name='爨文化博物馆 · 北门 · 南碑瑰宝';
  section.position.set(origin[0],baseY,origin[1]);
  section.rotation.y=-angle;
  root.add(section);
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const smallBead=new THREE.SphereGeometry(1,8,6);
  const rows=new Map();
  const rand=(n)=>{
    const v=Math.sin(n*173.78+34.36)*43758.5453;
    return v-Math.floor(v);
  };
  function material(color,texture=null,side=THREE.FrontSide) {
    const result=new THREE.MeshStandardMaterial({color,map:texture,roughness:.91,side});
    result.userData._disposableCampusMat=true;
    return result;
  }
  function texture(w,h,paint) {
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    paint(ctx,w,h);
    const result=new THREE.CanvasTexture(canvas);
    result.colorSpace=THREE.SRGBColorSpace;
    result.anisotropy=4;
    return result;
  }
  const brick=material('#fcf7ee',texture(256,512,(ctx,w,h)=>{
    ctx.fillStyle='#a0a09b';ctx.fillRect(0,0,w,h);
    for(let row=0;row<20;row++)for(let col=-1;col<4;col++){
      const y=row*h/20,x=col*w/3+(row%2)*w/6;
      const shade=Math.round(48+rand(row*4+col)*30);
      ctx.fillStyle='rgb('+shade+','+(shade+7)+','+(shade+13)+')';
      ctx.fillRect(x+.9,y+1.1,w/3-1.7,h/20-1.8);
      ctx.fillStyle='#dfdfcf1a';ctx.fillRect(x+2,y+2,w/3-4,1);
    }
    for(let i=0;i<2400;i++){
      ctx.fillStyle=i%2?'#bbb9ae28':'#171d2323';
      ctx.fillRect(rand(i*3)*w,rand(i*3+1)*h,1+rand(i*3+2)*3,1);
    }
  }));
  const plaster=material('#f3e8d4'), white=material('#e5dece');
  const red=material('#822436'),redLight=material('#a44149'),redDark=material('#3d1719');
  const recess=material('#243334'), glass=material('#bcae96');
  const teal=material('#315853'), eaveBlue=material('#31435a'), foot=material('#656d72');
  const antique=material('#a58e67'), gold=material('#bd8f47');
  const sill=material('#92978e'), concrete=material('#aca28e'), concreteLight=material('#c1b6a2');
  const greenery=material('#647848');
  const topSteps=material('#d8cfba',texture(512,192,(ctx,w,h)=>{
    ctx.fillStyle='#96907f';ctx.fillRect(0,0,w,h);
    for(let row=0;row<5;row++)for(let col=0;col<16;col++){
      const g=167+Math.floor(rand(row*23+col)*28);
      ctx.fillStyle='rgb('+g+','+(g-7)+','+(g-20)+')';
      ctx.fillRect(col*w/16+1,row*h/5+1,w/16-1.5,h/5-1.5);
    }
    for(let i=0;i<2900;i++){
      ctx.fillStyle=i%2?'#544c342a':'#f1efe73c';
      ctx.fillRect(rand(3*i)*w,rand(3*i+1)*h,1+2*rand(3*i+2),1);
    }
  }));
  const painted=material('#faf1e3',texture(1024,192,(ctx,w,h)=>{
    ctx.fillStyle='#203a39';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#294d4c';ctx.fillRect(0,13,w,147);
    ctx.strokeStyle='#b69859';ctx.lineWidth=2;
    for(const y of [8,17,155,171,183]){
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();
    }
    for(let k=0;k<12;k++){
      const x=k*w/12+4,width=w/12-8;
      ctx.fillStyle=k%2?'#667761':'#b7a77e';
      ctx.fillRect(x,26,width,119);
      ctx.fillStyle='#283e46';ctx.fillRect(x+4,30,width-8,111);
      ctx.strokeStyle=k%3?'#bfa263':'#80aaa1';
      ctx.lineWidth=2.5;
      for(let j=0;j<4;j++){
        const y=45+j*25;
        ctx.beginPath();ctx.moveTo(x+6,y+10);
        ctx.bezierCurveTo(x+10,y-6,x+26,y-6,x+28,y+7);
        ctx.bezierCurveTo(x+40,y-14,x+58,y-10,x+width-4,y+5);
        ctx.stroke();
      }
      ctx.strokeStyle='#759883';ctx.strokeRect(x,26,width,119);
    }
  }));
  const plaque=material('#fff1cf',texture(768,262,(ctx,w,h)=>{
    const glow=ctx.createLinearGradient(0,0,w*.2,h);
    glow.addColorStop(0,'#91384a');glow.addColorStop(1,'#6b2534');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      ctx.lineWidth=j?2:8;ctx.strokeStyle=j%2?'#a27a47':'#e1b76b';
      const x=15+8*j;
      ctx.strokeRect(x,x,w-x*2,h-x*2);
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='700 126px KaiTi, STKaiti, "Microsoft YaHei", serif';
    ctx.fillStyle='#a5773c';
    [...'寶瑰碑南'].forEach((text,i)=>ctx.fillText(text,141+i*162+3,143));
    ctx.fillStyle='#ebc272';
    [...'寶瑰碑南'].forEach((text,i)=>ctx.fillText(text,141+i*162,139));
  }));
  const steleFrame=material('#667f8b');
  const steleColor=material('#b8b09c',texture(192,144,(ctx,w,h)=>{
    ctx.fillStyle='#bbb3a0';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#786e5b';ctx.strokeRect(8,8,w-16,h-16);
    for(let i=0;i<280;i++){
      ctx.fillStyle=i%2?'#8b837a25':'#eee3c533';
      ctx.fillRect(rand(i*4)*w,rand(i*4+1)*h,2+6*rand(i*4+2),2);
    }
  }));
  const roofPalette=['#a45839','#b76a40','#c47849','#d6945f','#8c5c41']
    .map(color=>material(color,null,THREE.DoubleSide));
  const roofShade=material('#443c36',null,THREE.DoubleSide);
  const crest=material('#986745');

  function addShape(geo,mat,x,y,z,w,h,d,rotation=0) {
    let row=rows.get(mat);
    if(!row){row={box:[],bead:[]};rows.set(mat,row);}
    row[geo===boxGeo?'box':'bead'].push([x,y,z,w,h,d,rotation]);
  }
  function box(x,y,z,w,h,d,mat){addShape(boxGeo,mat,x,y,z,w,h,d);}
  function bead(x,y,z,w,h,d,mat){addShape(smallBead,mat,x,y,z,w,h,d);}
  function obstacle(minX,maxX,minZ,maxZ){
    footprints.push([[minX,minZ],[maxX,minZ],[maxX,maxZ],[minX,maxZ]].map(([x,z])=>museumPoint(x,z)));
  }
  const at=terrace;
  box(0,-.026,8.75,15.5,.10,12.13,topSteps);
  box(-7.68,.024,8.75,.18,.09,12.12,concrete);
  box(7.68,.024,8.75,.18,.09,12.12,concrete);
  box(0,at-.05,-6.95,22.8,.1,15.21,topSteps);
  for(let i=0;i<4;i++){
    const h=at*(i+1)/4, z=stairRun-(i+.5)*(stairRun-.64)/4;
    box(0,h/2,z,16.6,h,(stairRun-.64)/4+.014,i%2?concreteLight:topSteps);
  }
  for(const side of [-1,1]){
    box(side*9.98,at+.22,2.15,2.31,.44,2.51,concrete);
    box(side*9.98,at+.46,2.15,2.4,.12,2.64,topSteps);
  }

  function roof({x,z,half,depth,eave,rise,tip,rows:rowCount,hip}){
    const across=2*half, tiles=Math.round(across/.205);
    const strips=Array.from({length:roofPalette.length+1},()=>[]);
    const quads=(list,a,b,c,d)=>list.push(...a,...b,...c,...a,...c,...d);
    function surface(u,v,side,channel=0){
      const w=half-hip*v;
      const bow=tip*(Math.abs(u)*.83+u*u*.17)**7*(1-v)**2;
      const y=eave+rise*(v**1.53)+bow+channel;
      return [x+w*u,y,z+side*depth*(1-v)];
    }
    for(const side of [-1,1]){
      for(let a=0;a<tiles;a++)for(let b=0;b<4;b++)for(let j=0;j<rowCount;j++){
        const u0=-1+(a+b/4)*2/tiles,u1=-1+(a+(b+1)/4)*2/tiles;
        const v0=j/rowCount,v1=(j+1)/rowCount;
        const channel0=.066*Math.sin(Math.PI*b/4),channel1=.066*Math.sin(Math.PI*(b+1)/4);
        const tone=Math.floor(rand(a*27+j*17)*4);
        const idx=b===0||b===3?(tone+2)%5:tone;
        quads(strips[idx],surface(u0,v0,side,channel0),surface(u1,v0,side,channel1),
          surface(u1,v1,side,channel1+.012),surface(u0,v1,side,channel0+.012));
      }
      for(let i=0;i<tiles;i++){
        const u=-1+(i+.5)*2/tiles;
        const [bx,by,bz]=surface(u,0,side,.023);
        bead(bx,by,bz+side*.027,.086,.081,.047,crest);
        const u0=-1+i*2/tiles,u1=-1+(i+1)*2/tiles;
        const a=surface(u0,0,side),b=surface(u1,0,side);
        quads(strips[5],a,b,[b[0],b[1]-.16,b[2]],[a[0],a[1]-.16,a[2]]);
      }
    }
    for(const end of [-1,1]){
      const a=surface(end,0,1),b=surface(end,0,-1),d=surface(end,1,1);
      strips[5].push(...a,...b,...d);
      for(const side of [-1,1]){
        for(let j=0;j<8;j++){
          const t=j/8,t1=(j+1)/8;
          const a=surface(end,t,side,.080),b=surface(end,t1,side,.080);
          const p=[a[0]-end*.11,a[1]+.19,a[2]];
          const q=[b[0]-end*.11,b[1]+.19,b[2]];
          quads(strips[2],a,b,q,p);
        }
        const [u,v,r]=surface(end,0,side,.07);
        bead(u-end*.14,v+.36,r-side*.13,.11,.32,.11,crest);
        bead(u-end*.24,v+.63,r-side*.18,.105,.120,.094,crest);
      }
    }
    box(x,eave+rise+.102,z,(half-hip)*2,.21,.22,crest);
    for(const end of [-1,1]){
      const u=x+end*(half-hip-.15);
      bead(u,eave+rise+.28,z,.12,.25,.13,crest);
      bead(u+end*.09,eave+rise+.49,z,.105,.126,.093,crest);
    }
    strips.forEach((data,i)=>{
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
      geo.computeVertexNormals();
      const mesh=new THREE.Mesh(geo,i===5?roofShade:roofPalette[i]);
      section.add(mesh);
    });
  }
  function shutter(x,height,z,width,isDoor=false) {
    const y=at+height/2+(isDoor?0:.93);
    box(x,y,z,width,height,.16,redDark);
    box(x,y,z+.08,width-.10,height-.10,.10,red);
    for(const face of [-1,1]){
      const front=z+face*.17;
      for(const edge of [-1,1]){
        box(x+edge*(width/2-.065),y,front,.115,height,.084,redLight);
        box(x,y+edge*(height/2-.055),front,width,.10,.084,redLight);
      }
      const divisions=isDoor?1:4;
      for(let j=0;j<divisions;j++){
        const spacing=(width-.26)/divisions;
        const vx=x-width*.5+.13+(j+.5)*spacing;
        if(!isDoor){
          box(vx,y,front+face*.034,spacing*.68,height*.48,.019,recess);
          box(vx,y,front+face*.057,spacing*.53,height*.46,.022,glass);
          box(vx-spacing*.41,y,front+face*.038,.046,height*.64,.05,redLight);
          for(const dir of [-1,1])bead(vx,y+dir*height*.397,front+face*.063,.073,.054,.015,antique);
        }
      }
      for(const pos of isDoor?[-.22,.15,.37]:[-.35,.32]){
        box(x,y+height*pos,front,width*.89,.062,.047,redLight);
      }
      if(isDoor)bead(x+(x<0?.38:-.38),y-.05,front+face*.065,.073,.082,.027,gold);
    }
  }
  function opening(x,z,half,span,height,inner=false) {
    const base=at;
    const gap=inner?1.11:1.63;
    for(const side of [-1,1]){
      box(x+side*(half+.10),base+height/2,z,.58,height,1.17,brick);
      box(x+side*(half+.10),base+.14,z,.69,.28,1.28,foot);
      const leafWidth=half-gap/2-.19;
      const leafX=x+side*(gap/2+leafWidth/2);
      shutter(leafX,height*.705,z+.48,leafWidth,true);
      box(leafX,base+height*.353,z-.21,leafWidth,height*.706,.09,redDark);
      obstacle(leafX-leafWidth/2,leafX+leafWidth/2,z-.5,z+.64);
      obstacle(x+side*(half+.10)-.30,x+side*(half+.10)+.30,z-.60,z+.60);
    }
    box(x,base+height*.828,z,span,height*.35,1.06,plaster);
    box(x,base+height*.795,z+.58,span,.46,.135,painted);
    box(x,base+height*.946,z+.575,span+.62,.42,.18,painted);
    if(!inner){
      box(x,base+height*.833,z+.737,2.65,.86,.131,redDark);
      box(x,base+height*.833,z+.824,2.55,.81,.021,plaque);
    }
    box(x,base+.065,z+.21,2*half,.135,1.06,sill);
  }
  for(const side of [-1,1]){
    const x=side*7.69;
    box(x,at+1.66,-.38,10.32,3.32,1.05,plaster);
    box(x,at+.13,.18,10.32,.26,.22,foot);
    box(x,at+3.31,.23,10.53,.70,.30,painted);
    box(x,at+3.69,.28,10.60,.11,.36,eaveBlue);
    box(x,at+2.94,.245,10.51,.085,.28,teal);
    for(const u of [4.8,9.7]){
      shutter(side*u,1.66,.25,2.82);
      box(side*u,at+.91,.34,3.0,.093,.31,sill);
    }
    box(side*7.23,at+1.77,.228,1.21,1.01,.079,steleFrame);
    box(side*7.23,at+1.77,.274,1.02,.83,.018,steleColor);
    for(const u of [3.6,7.4,11.9]){
      box(side*u,at+3.59,.61,.22,.26,.59,eaveBlue);
      box(side*u,at+3.44,.52,.14,.25,.38,teal);
    }
    roof({x,z:-.25,half:5.37,depth:1.11,eave:at+3.75,rise:.47,tip:.34,rows:7,hip:.45});
    obstacle(x-5.16,x+5.16,-.91,.15);
  }
  opening(0,.02,2.36,4.68,4.63);
  roof({x:0,z:-.19,half:3.38,depth:1.53,eave:at+4.86,rise:.68,tip:1.11,rows:10,hip:.77});

  // Frame the view through the opening with the inner court visible in the reference.
  for(const side of [-1,1]){
    box(side*9.8,at+1.35,-7.40,.31,2.70,13.5,white);
    box(side*9.8,at+2.74,-7.40,.51,.14,13.66,crest);
    obstacle(side*9.8-.21,side*9.8+.21,-14.2,-.61);
    box(side*4.45,at+.15,-5.42,4.13,.30,2.42,sill);
    box(side*4.45,at+.315,-5.42,3.87,.058,2.18,greenery);
  }
  opening(0,-12.3,1.91,3.80,3.51,true);
  roof({x:0,z:-12.3,half:2.73,depth:1.15,eave:at+3.70,rise:.53,tip:.62,rows:7,hip:.63});
  for(const side of [-1,1]){
    // South courtyard wall. The pierced fan and bamboo flank the inner gate.
    const x=side*5.78, clay=material('#ae4634');
    for(const k of [-1,1])box(x+k*2.2,at+1.33,-12.39,2.44,2.66,.53,clay);
    box(x,at+.49,-12.39,1.96,.98,.53,clay);
    box(x,at+2.41,-12.39,1.96,.5,.53,clay);
    const shape=new THREE.Shape();
    shape.moveTo(-.98,0);shape.lineTo(.98,0);shape.lineTo(.98,1.18);shape.lineTo(-.98,1.18);shape.closePath();
    const hole=new THREE.Path();
    hole.moveTo(-.86,.82);hole.quadraticCurveTo(0,1.32,.86,.82);
    hole.lineTo(.4,.12);hole.quadraticCurveTo(0,.38,-.4,.12);hole.closePath();
    shape.holes.push(hole);
    const fan=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.56,bevelEnabled:false}),white);
    fan.position.set(x,at+.98,-12.67);section.add(fan);
    for(const k of [-1,0,1])box(x+k*.27,at+1.6,-12.38,.056,.87,.12,white);
    for(let i=0;i<8;i++){
      const u=x+side*(1.08+i*.16),z=-11.74+rand(i)*.29,h=2.2+rand(i+12)*1.74;
      box(u,at+h/2,z,.057,h,.057,greenery);
      for(let j=0;j<9;j++){
        const a=i*2+j*2.4;
        addShape(smallBead,greenery,u+.24*Math.cos(a),at+h-j*.145,z+.24*Math.sin(a),.33,.036,.064,-a);
      }
    }
    obstacle(x+side*1.66-.73,x+side*1.66+.73,-12.1,-11.32);
    box(side*5.78,at+2.72,-12.39,6.95,.16,.72,crest);
    obstacle(side*5.78-3.42,side*5.78+3.42,-12.65,-12.12);
  }

  const dummy=new THREE.Object3D();
  for(const [mat,row] of rows){
    for(const [geo,instances] of [[boxGeo,row.box],[smallBead,row.bead]]){
      if(!instances.length)continue;
      const mesh=new THREE.InstancedMesh(geo,mat,instances.length);
      for(const [i,[x,y,z,w,h,d,rotation]] of instances.entries()){
        dummy.position.set(x,y,z);
        dummy.scale.set(w,h,d);
        dummy.rotation.y=rotation;
        dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
      section.add(mesh);
    }
  }
}
