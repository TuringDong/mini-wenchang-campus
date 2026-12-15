import * as THREE from '../../../../../vendor/three/build/three.module.js';

// Use the same embedded badge as the uniform, without its white paper background.
function towerSign(root){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=1536;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='bold 137px KaiTi, STKaiti, serif';
  ctx.shadowColor='#321c18';ctx.shadowOffsetX=5;ctx.shadowOffsetY=6;
  ctx.fillStyle='#e1b864';
  [...'曲靖市第一中学'].forEach((ch,i)=>ctx.fillText(ch,192,375+i*172));
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  material.userData._disposableCampusMat=true;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.12,8.48),material);
  sign.position.set(9.2,4.62,75.69);
  root.add(sign);
  const badge=document.querySelector('#school-badge');
  if(!badge)return;
  function drawBadge(){
    if(!badge.naturalWidth)return;
    ctx.shadowColor='transparent';
    ctx.drawImage(badge,0,0,640,574,33,1,318,285);
    const pixels=ctx.getImageData(0,0,384,290);
    const data=pixels.data;
    for(let i=0;i<data.length;i+=4){
      if(Math.min(data[i],data[i+1],data[i+2])>145)data[i+3]=0;
    }
    ctx.putImageData(pixels,0,0);
    texture.needsUpdate=true;
  }
  if(badge.complete)drawBadge();
  else badge.addEventListener('load',drawBadge,{once:true});
}

export function buildGate({box,namePlate},root){
  const stone='#c4c1b9',seam='#8c8984',iron='#383537',glass='#455862',bronze='#695142';
  function block(x,z,w,d,lo,hi,color,solid=false){
    box(x,z,w,d,lo,hi,{wall:color,roof:color,style:'solid'},solid);
  }
  // June 2023 front view. Preserve both original pavilion footprints.
  for(const [x,w,d] of [[-14,10.7,6.1],[14.9,10.1,6]]){
    const front=73+d/2;
    block(x,73,w,d,0,3.42,stone,true);
    for(let i=1;i<11;i++)block(x+w*(i/11-.5),front+.012,.018,.02,0,3.42,seam);
    for(let i=1;i<5;i++)block(x,front+.013,w,.022,i*.68,i*.68+.018,seam);
    block(x,73,w+.25,d+.25,3.42,3.55,bronze);
    block(x,73,w,d,3.55,4.04,iron);
    for(let i=-2;i<=2;i++){
      block(x+i*w/5,front+.04,w/5-.12,.09,3.6,3.98,glass);
      block(x+i*w/5,front+.23,.25,.47,3.62,4.05,bronze);
    }
    block(x,73,w+.9,d+1.12,4.04,4.18,'#49372e');
    block(x,73,w+1.1,d+1.32,4.18,4.32,'#98785c');
  }
  // Recessed dark panels and the wraparound corner window.
  for(const [x,w] of [[-16.92,4.25],[-11.2,2.8],[11.55,2.7]]){
    const z=x<0?76.1:76.05;
    block(x,z,w,.08,.12,2.88,iron);
    for(let i=-1;i<=1;i++)for(const [lo,hi] of [[.22,1.78],[1.86,2.8]]){
      block(x+i*w/3,z+.065,w/3-.065,.06,lo,hi,glass);
    }
  }
  block(-8.6,74.45,.11,2.74,.58,2.87,glass);
  for(const z of [73.18,74.45,75.72])block(-8.52,z,.07,.075,.55,2.88,iron);
  block(-8.52,74.45,.07,2.76,1.78,1.86,iron);
  block(-12,76.13,6.46,.2,2.89,3.4,'#ece6d9');
  block(-12,76.25,6.42,.06,2.94,3.35,'#182b72');
  namePlate('校园  警务室',-12,3.14,76.35,5.6,.78,'#fffaf1');
  block(-12.32,76.3,.23,.04,3.05,3.25,'#eeb74c');
  block(-12.32,76.33,.14,.03,3.1,3.24,'#b73427');

  block(9.2,74.4,2.35,2.3,0,7.05,stone,true);
  block(9.2,74.4,2.15,2.22,7.05,9.05,'#956258');
  block(9.2,75.57,2.13,.14,0,9.04,'#92594f');
  for(let i=1;i<12;i++)block(9.2,75.65,2.12,.018,i*.75,i*.75+.014,'#71453f');
  towerSign(root);

  for(const side of [-1,1]){
    const x=side<0?-8.6:7.99;
    block(x-side,73,2.12,.21,.15,.22,iron,true);
    for(let i=0;i<11;i++){
      const center=x-side*i*.2;
      block(center,73,.12,.34,.12,1.54,'#808b8f');
      block(center,73,.16,.38,.02,.18,iron);
      block(center,73,.15,.37,1.48,1.59,'#bbc2c1');
    }
    block(x-side*2.2,73,.31,.52,0,1.54,'#aab0ad',true);
    block(x-side*2.2,73.28,.24,.05,.89,1.42,iron);
  }
}
