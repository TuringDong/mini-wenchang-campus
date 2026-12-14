import { aerialCenter, aerialHeading, groundHeight } from '../core/plan.js';
import { inside } from '../core/collision.js';
import { projection, overview } from './projection.js';
import { drawPath, drawSurvey, drawPlaces, fitCanvas, footprint, playerMarker } from './overlay.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const home={x:aerialCenter[0],z:aerialCenter[1],zoom:1};
export function createChart(dialog,survey,world,player,state,choose,drop){
  const $=s=>dialog.querySelector(s);
  const canvas=$('.atlas-art'),base=$('.atlas-base'),stage=$('.atlas-stage');
  const camera={...home,heading:aerialHeading,pitch:Math.PI/2};
  let view,hits=[],dirty=true,frame=0,hover=null,flight=0;
  function project(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    const bounds=overview(camera.heading,camera.pitch);
    const pad=w<600?32:66;
    const scale=Math.max(.08,Math.min((w-pad)/bounds.width,(h-(w<600?102:74))/bounds.height))*camera.zoom;
    return projection({...camera,w,h,scale});
  }
  function render(){
    frame=0;
    if(!dialog.open||stage.hidden)return;
    if(dirty){
      view=project();
      const {w,h,scale}=view;
      const ctx=fitCanvas(base,w,h);
      survey.paint(ctx,view,state.tilted);
      const units=[1,2,5,10,20,25,50,100,200,500].filter(n=>n*scale<90).at(-1)||1;
      $('.atlas-scale').innerHTML=units+' m<i style="width:'+units*scale+'px"></i>';
      dirty=false;
    }
    const ctx=fitCanvas(canvas,view.w,view.h);
    if(state.layers.survey)drawSurvey(ctx,view,world);
    footprint(ctx,view,state.selected);
    if(hover!==state.selected)footprint(ctx,view,hover);
    if(state.layers.route)drawPath(ctx,view,state.path,false,state.tab==='tours');
    hits=drawPlaces(ctx,view,state.visible,{selected:state.selected,hover,
      visited:state.visited,showNames:state.layers.names,showIcons:state.layers.icons,player});
    playerMarker(ctx,view,player,state.yaw);
  }
  function redraw(full=true){
    dirty ||= full;
    if(!frame)frame=requestAnimationFrame(render);
  }
  function fly(to,animate=true){
    const start=performance.now(),from={...camera},id=++flight;
    const duration=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?350:0;
    function move(now){
      if(id!==flight||!dialog.open)return;
      const t=duration?clamp((now-start)/duration,0,1):1;
      for(const key of Object.keys(to))camera[key]=from[key]+(to[key]-from[key])*(1-(1-t)**3);
      redraw();
      if(t<1)requestAnimationFrame(move);
    }
    move(start);
  }
  function focus(p,zoom=2.3){
    const lift=state.tilted?(p.block?.height||0)*.65:0;
    const offset=lift/Math.tan(camera.pitch);
    fly({x:p.anchor.x-Math.sin(camera.heading)*offset,
         z:p.anchor.z-Math.cos(camera.heading)*offset,zoom});
  }
  function showRoute(path){
    const pts=path.map(p=>({x:p.x,z:p.z}));
    const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z);
    const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
    const v=project();
    const check=projection({...v,x,z,scale:1});
    let zoom=4;
    for(const p of pts){
      const [u,b]=check.point(p.x,p.z);
      zoom=Math.min(zoom,(v.w*.39)/Math.abs(u-v.w/2),Math.max(40,v.h/2-85)/Math.abs(b-v.h/2));
    }
    fly({x,z,zoom:clamp(zoom*camera.zoom/v.scale,.87,4)});
  }
  function transform(from,to,factor){
    flight++;
    const before=project().ground(...from);
    camera.zoom=clamp(camera.zoom*factor,.78,7);
    const after=project().ground(...to);
    camera.x=clamp(camera.x+before.x-after.x,world.bounds.minX,world.bounds.maxX);
    camera.z=clamp(camera.z+before.z-after.z,world.bounds.minZ,world.bounds.maxZ);
    redraw();
  }
  function action(key){
    const mid=[canvas.clientWidth/2,canvas.clientHeight/2];
    if(key==='plus'||key==='minus')transform(mid,mid,key==='plus'?1.35:1/1.35);
    if(key==='home')fly({...home,heading:aerialHeading},!state.tilted);
    if(key==='locate')focus({anchor:player.position},Math.max(camera.zoom,2.5));
    if(key==='rotate'){
      fly({heading:camera.heading+Math.PI/4},false);
      if(state.tab==='tours')showRoute(state.path);
      else if(state.selected)focus(state.selected,camera.zoom);
    }
    if(key==='flat'||key==='tilt'){
      state.tilted=key==='tilt';
      fly({pitch:state.tilted ? .76 : Math.PI/2,heading:aerialHeading},false);
      if(state.selected)focus(state.selected,state.selected.category==='sport'?1.6:2.4);
      else if(state.tab==='tours')showRoute(state.path);
    }
  }
  function ground(pos){
    let p=view.ground(...pos);
    for(let i=0;i<2;i++)p=view.ground(...pos,groundHeight(p.x,p.z));
    return p;
  }
  function pick(pos){
    const [u,v]=pos;
    const hit=hits.find(({rect:[x,y,w,h]})=>u>=x-3&&u<=x+w+3&&v>=y-3&&v<=y+h+3);
    if(hit)return hit.p;
    return state.pickable.find(p=>{
      if(!p.ring)return false;
      const top=(p.block?.height||0)+groundHeight(p.anchor.x,p.anchor.z);
      return [top,top*.5,0].some(y=>{
        const q=view.ground(u,v,y);
        return inside(p.ring,q.x,q.z);
      });
    });
  }

  const pointers=new Map();
  const local=e=>{
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  };
  function gesture(){
    const [a,b]=pointers.values();
    return b?{at:[(a[0]+b[0])/2,(a[1]+b[1])/2],gap:Math.max(8,Math.hypot(a[0]-b[0],a[1]-b[1]))}
      :{at:a,gap:1};
  }
  let start=null,moved=false;
  canvas.onpointerdown=e=>{
    if(e.button!==0||!view||pointers.size>=2)return;
    flight++;
    canvas.setPointerCapture(e.pointerId);
    start=local(e);pointers.set(e.pointerId,start);
    moved=pointers.size>1;
  };
  canvas.onpointermove=e=>{
    if(!view)return;
    const pos=local(e);
    if(pointers.has(e.pointerId)){
      const a=gesture();
      pointers.set(e.pointerId,pos);
      const b=gesture();
      moved ||= Math.hypot(pos[0]-start[0],pos[1]-start[1])>4;
      if(moved){hover=null;transform(a.at,b.at,b.gap/a.gap);}
      return;
    }
    const p=pick(pos);
    if(hover!==p){hover=p;redraw(false);}
    canvas.style.cursor=state.pinning?'crosshair':p?'pointer':'grab';
    if(state.layers.survey){
      const {x,z}=ground(pos);
      $('.atlas-readout').textContent='X '+x.toFixed(1)+'   Z '+z.toFixed(1)+'   Y '+groundHeight(x,z).toFixed(1)+
        (p?'\n'+(p.block?.id||p.id)+(p.block?.height?'  '+p.block.height+' m':''):'');
    }
  };
  canvas.onpointerleave=()=>{hover=null;redraw(false);};
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId)||moved||!view)return;
    const pos=local(e);
    if(state.pinning){drop(ground(pos));return;}
    const p=pick(pos);
    hover=null;
    if(p)choose(p);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);};
  canvas.onwheel=e=>{
    e.preventDefault();
    transform(local(e),local(e),Math.exp(-clamp(e.deltaY,-200,200)*.002));
  };
  canvas.onkeydown=e=>{
    const dir={ArrowUp:[0,55],ArrowDown:[0,-55],ArrowLeft:[55,0],ArrowRight:[-55,0]}[e.key];
    if(dir){e.preventDefault();transform([0,0],dir,1);}
    if(e.key==='+'||e.key==='=')action('plus');
    if(e.key==='-')action('minus');
  };
  new ResizeObserver(()=>redraw()).observe(stage);
  return {redraw,focus,action,showRoute,reset(){
    pointers.clear();hover=null;
    fly({...home,heading:aerialHeading,pitch:state.tilted ? .76 : Math.PI/2},false);
  }};
}
