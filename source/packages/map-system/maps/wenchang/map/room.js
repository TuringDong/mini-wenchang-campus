import { disk, fitCanvas } from './overlay.js';
import { icon } from './icons.js';

// Indoor layouts have an independent local frame. Keep the outdoor player's
// position intact and reuse the room's actual obstacles and authored views.
export function createRoomPlan(dialog,close){
  const container=dialog.querySelector('.atlas-floor');
  const canvas=container.querySelector('canvas');
  let visit=null;
  function draw(){
    if(!visit||container.hidden||!dialog.open)return;
    const {width,depth,obstacles,views}=visit.room;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.max(1,Math.min((w-54)/width,(h-66)/depth));
    const ctx=fitCanvas(canvas,w,h);
    ctx.translate(w/2,h/2);
    ctx.shadowColor='#284f3b30';ctx.shadowBlur=20;
    ctx.fillStyle='#fffdf2';ctx.strokeStyle='#436259';ctx.lineWidth=3;
    const rect=[-width*scale/2,-depth*scale/2,width*scale,depth*scale];
    ctx.fillRect(...rect);ctx.strokeRect(...rect);ctx.shadowBlur=0;
    ctx.beginPath();
    for(let x=1;x<width;x++){
      ctx.moveTo((x-width/2)*scale,rect[1]);ctx.lineTo((x-width/2)*scale,-rect[1]);
    }
    for(let z=1;z<depth;z++){
      ctx.moveTo(rect[0],(z-depth/2)*scale);ctx.lineTo(-rect[0],(z-depth/2)*scale);
    }
    ctx.strokeStyle='#eeeade';ctx.lineWidth=1;ctx.stroke();
    for(const o of obstacles){
      ctx.beginPath();ctx.roundRect((o.x-o.w/2)*scale,(o.z-o.d/2)*scale,o.w*scale,o.d*scale,2);
      ctx.fillStyle='#c7ae91';ctx.fill();ctx.strokeStyle='#9c826b';ctx.stroke();
    }
    const {x,z}=visit.camera.position;
    const yaw=visit.camera.rotation.y;
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold 13px system-ui';
    views.forEach((p,i)=>{
      const u=p.x*scale,v=p.z*scale;
      disk(ctx,u,v,12,'#1f6759','white',2);
      ctx.fillStyle='#fff';ctx.fillText(i+1,u,v);
    });
    ctx.save();ctx.translate(x*scale,z*scale);ctx.rotate(-yaw);
    ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(11,10);ctx.lineTo(0,5);ctx.lineTo(-11,10);ctx.closePath();
    ctx.fillStyle='#146dec';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
    canvas.onclick=e=>{
      const r=canvas.getBoundingClientRect();
      const i=views.findIndex(p=>Math.hypot(e.clientX-r.left-w/2-p.x*scale,e.clientY-r.top-h/2-p.z*scale)<20);
      if(i!==-1)go(i);
    };
  }
  function go(i){
    visit.view(i);close();
  }
  function show(current,list){
    visit=current;container.hidden=false;
    list.replaceChildren();
    const title=document.createElement('h3');title.textContent=visit.entry.name;
    const intro=document.createElement('p');intro.className='atlas-empty';
    intro.textContent='蓝色箭头是当前朝向，点击编号切换观察位置。';
    list.append(title,intro);
    visit.room.views.forEach((point,i)=>{
      const btn=document.createElement('button');
      btn.className='atlas-item';btn.innerHTML='<i></i><span></span>'+icon('next');
      btn.querySelector('i').textContent=i+1;btn.querySelector('span').textContent=point.name;
      btn.onclick=()=>go(i);
      list.append(btn);
    });
    requestAnimationFrame(draw);
  }
  new ResizeObserver(draw).observe(container);
  return {show,hide(){container.hidden=true;visit=null;canvas.onclick=null;}};
}
