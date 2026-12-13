export function bindJoystick(pad, knob, runButton, onVector) {
  let drag=null;
  let running=false;
  let current=[0,0,0];
  const dispatch=()=>onVector(...current,running);
  const reset=()=>{
    drag=null;
    current=[0,0,0];
    knob.style.transform='translate(-50%, -50%)';
    pad.classList.remove('is-held');
    dispatch();
  };
  function update(event){
    if(drag?.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    const length=Math.hypot(dx,dy),max=drag.radius;
    const magnitude=Math.max(0,(Math.min(length,max)-4)/(max-4));
    const angle=length?[dx/length,dy/length]:[0,0];
    current=[...angle,magnitude];
    knob.style.transform='translate(calc(-50% + '+(angle[0]*Math.min(length,max))+
      'px), calc(-50% + '+(angle[1]*Math.min(length,max))+'px))';
    dispatch();
  }
  pad.addEventListener('pointerdown',event=>{
    if(drag||event.button!==0)return;
    event.preventDefault();
    const box=pad.getBoundingClientRect();
    drag={id:event.pointerId,x:box.left+box.width*.5,y:box.top+box.height*.5,radius:Math.max(16,box.width*.33)};
    pad.setPointerCapture(event.pointerId);
    pad.classList.add('is-held');
    update(event);
  });
  pad.addEventListener('pointermove',update);
  for(const end of ['pointerup','pointercancel','lostpointercapture']){
    pad.addEventListener(end,event=>{if(drag?.id===event.pointerId)reset();});
  }
  runButton.addEventListener('click',()=>{
    running=!running;
    runButton.setAttribute('aria-pressed',String(running));
    dispatch();
  });
  return reset;
}

export function bindViewGestures(canvas,{onRotate,onZoom}) {
  const points=new Map();
  const gap=()=>{
    const [a,b]=points.values();
    return b?Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||points.size>=2||(event.pointerType!=='touch'&&points.size))return;
    points.set(event.pointerId,{x:event.clientX,y:event.clientY});
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    const previous=points.get(event.pointerId);
    if(!previous)return;
    const oldGap=gap(),x=event.clientX,y=event.clientY;
    points.set(event.pointerId,{x,y});
    if(points.size===1)onRotate(x-previous.x,y-previous.y);
    else {
      const nextGap=gap();
      if(oldGap>10&&nextGap>10)onZoom(oldGap/nextGap);
    }
  });
  for(const end of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(end,event=>points.delete(event.pointerId));
  }
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    onZoom(Math.exp(event.deltaY*.0012));
  },{passive:false});
  return ()=>points.clear();
}
