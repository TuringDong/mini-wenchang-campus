import * as THREE from '../../../../vendor/three/build/three.module.js';
import { toLocal, aerialHeading as initialHeading, mapPaths, toOverview } from './plan.js';
import { blocks } from './layout.js';
import { PlayerController } from '../../../avatar-studio/src/character.js';
import { buildWenchangWorld, mapBuildings, mapOutline, mapPitches, route, tours } from './wenchang-world.js';
import { bindJoystick, bindViewGestures } from './touch-controls.js';
import { wearWenchangUniform } from './uniform.js';
import { createVisit, rooms } from './interiors/visit.js';
import { finishControls } from './interiors/finish-controls.js';

const libraryLabel=document.querySelector('#library-label');
const libraryFootprint=mapBuildings[blocks.findIndex(block=>block.id==='library')];
const libraryAnchor=new THREE.Vector3();
for(const [x,z] of libraryFootprint){
  libraryAnchor.x+=x/libraryFootprint.length;
  libraryAnchor.z+=z/libraryFootprint.length;
}
libraryAnchor.y=23;
const labelPoint=new THREE.Vector3();
let aerialFocus=toLocal([69,4]),southAerial=false;
const southView=document.querySelector('#south-view');
const viewport=document.querySelector('.viewport');
const labels=[];
function label(text,u,v,height){
  const el=document.createElement('span');
  el.className='site-label'; el.textContent=text; el.hidden=true;
  viewport.append(el);
  const [x,z]=toLocal([u,v]);
  labels.push({el,anchor:new THREE.Vector3(x,height,z)});
}
for(const id of ['arc','track-wing','far-wing','east-wing','old-dorm','toilet']){
  const b=blocks.find(b=>b.id===id);
  const [u,v]=b.ring.reduce(([a,c],[x,y])=>[a+x/b.ring.length,c+y/b.ring.length],[0,0]);
  label(b.name,u,v,b.height+3);
}
label('东门',147,-25,7);
label('南门',-116,134,6);
label('空中连廊',43,51,21);
label('爨文化博物馆',-65,85,8);
label('明月亭',-128,-17,9);
label('下沉广场',-2,26,3);
label('小公园',51,94,7);
label('车库入口',79,-51,5);
label('车库出口',18,-40,5);
const status=document.querySelector('#game-status');
const stageName=document.querySelector('#stage-name');
const stageText=document.querySelector('#stage-text');
const tourButton=document.querySelector('#tour-button');
const tourSelect=document.querySelector('#tour-route');
const aerialButton=document.querySelector('#aerial-button');
const map=document.querySelector('#minimap');
const mapCtx=map.getContext('2d');
const waypointButtons=[...document.querySelectorAll('[data-stop]')];
const routeById=new Map(route.map(stop=>[stop.id,stop]));
const keys=new Set();
const touchMedia=matchMedia('(any-pointer: coarse)');
const forceTouch=new URLSearchParams(location.search).get('touch')==='1';
const touchMode=()=>forceTouch||touchMedia.matches||(navigator.maxTouchPoints>0 && innerWidth<1100);
const languageRoot=document.documentElement;
languageRoot.classList.toggle('touch-mode',touchMode());
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight']);
const world=buildWenchangWorld();
const scene=new THREE.Scene();
scene.background=new THREE.Color('#d3e3e8');
scene.fog=new THREE.FogExp2('#d3e3e8',.0035);
scene.add(world.root);
scene.add(new THREE.HemisphereLight('#f3f8fb','#9c997d',2.20));
const sunlight=new THREE.DirectionalLight('#fff0cf',2.06);
sunlight.position.set(-48,87,74);
scene.add(sunlight);

let renderer;
try {
  renderer=new THREE.WebGLRenderer({antialias:!touchMode(),powerPreference:touchMode()?'default':'high-performance'});
} catch(error) {
  status.textContent='浏览器未能启动 WebGL。';
  viewport.querySelector('.loading').textContent='这个浏览器暂时无法渲染 3D 场景。';
  throw error;
}
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.02;
renderer.domElement.setAttribute('aria-label','文昌校区 3D 场景');
renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  status.textContent='3D 渲染已暂停，请刷新重试。';
});
viewport.prepend(renderer.domElement);
viewport.querySelector('.loading').remove();

const camera=new THREE.PerspectiveCamera(49,1,.13,1800);
const movementCamera=new THREE.PerspectiveCamera();
const player=new PlayerController(scene,world.bounds,world.colliders,{
  getGroundY:world.getGroundY,
  isBlocked:world.isBlocked
});
wearWenchangUniform(player, document.querySelector('#school-badge'));
player.teleport(world.defaultSpawn.x,world.defaultSpawn.z,Math.PI);
const avatarShadow=new THREE.Mesh(new THREE.CircleGeometry(.67,28),
  new THREE.MeshBasicMaterial({color:'#293629',transparent:true,opacity:.24,depthWrite:false}));
avatarShadow.rotation.x=-Math.PI/2;
scene.add(avatarShadow);
let yaw=.12,elevation=.28,distance=9.4,aerial=false;
let guide=-1, activeStop=null;
let currentTour=tours.entry;
let cameraReady=false,aerialScale=1,aerialHeading=initialHeading;
const cameraTarget=new THREE.Vector3();
const desiredCamera=new THREE.Vector3();
const target=new THREE.Vector3();
const origin=new THREE.Vector3();
const ray=new THREE.Vector3();
const clamp=THREE.MathUtils.clamp;
const roomButtons=[...document.querySelectorAll('[data-room]')];
const enterRoom=document.querySelector('#enter-room');
const leaveRoom=document.querySelector('#leave-room');
const roomPanel=document.querySelector('.room-panel');
const mapLabel=document.querySelector('.map-card span');
const angles=document.querySelector('.angles');
const finishes=finishControls(document.querySelector('#tune-toggle'),document.querySelector('#finishes'));
let visit=null, joystick=[0,0,0,false];

function openRoom(entry){
  stopTour();
  clearKeys();
  setAerial(false);
  visit?.room.dispose();
  visit=createVisit(entry.create());
  renderer.shadowMap.enabled=true;
  visit.room.prepare(renderer,touchMode());
  finishes.bind(entry.id,visit.room.scene);
  viewport.classList.add('indoor');
  enterRoom.hidden=true;
  leaveRoom.hidden=roomPanel.hidden=false;
  mapLabel.textContent='位置示意';
  map.setAttribute('aria-label','室内位置与朝向');
  stageName.textContent=entry.name;
  document.querySelector('#room-info').textContent=entry.info;
  document.querySelector('#room-source').href=entry.source;
  angles.replaceChildren(...visit.room.views.map(({name},i)=>{
    const button=document.createElement('button');
    button.className='btn';
    button.textContent=name;
    button.onclick=()=>{clearKeys();visit.view(i);};
    return button;
  }));
  roomButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===entry.id)));
  waypointButtons.forEach(b=>b.setAttribute('aria-current','false'));
  status.textContent='可自由走动、拖动转向或切换观察位置。按 Esc 返回校园。';
}
function exitRoom(){
  if(!visit)return;
  clearKeys();
  visit.room.dispose();
  visit=null;
  renderer.shadowMap.enabled=false;
  finishes.unbind();
  roomPanel.hidden=leaveRoom.hidden=true;
  viewport.classList.remove('indoor');
  mapLabel.textContent='校园路线';
  map.setAttribute('aria-label','校园位置和所选路线略图');
  roomButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
  activeStop=null;
  updateStop();
  status.textContent='已返回校园';
}
leaveRoom.onclick=exitRoom;
for(const entry of rooms){
  roomButtons.find(b=>b.dataset.room===entry.id).onclick=()=>openRoom(entry);
}

function nearestStop(){
  const {x,z}=player.position;
  return route.reduce((best,stop)=>Math.hypot(x-stop.x,z-stop.z)<Math.hypot(x-best.x,z-best.z)?stop:best);
}
function updateStop(){
  const stop=nearestStop();
  const entry=rooms.find(item=>item.stop===stop.id);
  enterRoom.hidden=aerial||!entry||Math.hypot(player.position.x-stop.x,player.position.z-stop.z)>13;
  if(stop===activeStop)return;
  activeStop=stop;
  if(entry){
    enterRoom.textContent=entry.stop==='heritage'?'入馆参观':roomButtons.find(b=>b.dataset.room===entry.id).textContent;
    enterRoom.onclick=()=>openRoom(entry);
  }
  stageName.textContent=stop.name;
  stageText.textContent=stop.description;
  viewport.classList.toggle('museum-view',stop.id==='heritage');
  waypointButtons.forEach(button=>button.setAttribute('aria-current',button.dataset.stop===stop.id?'location':'false'));
}
function stopTour(message=''){
  if(guide>=0)player.clearMoveGoal();
  guide=-1;
  tourButton.textContent='沿路线自动走';
  tourButton.setAttribute('aria-pressed','false');
  if(message)status.textContent=message;
}
function setAerial(enabled,south=false){
  southAerial=south;
  aerialFocus=south?toLocal([24,38]):toLocal([69,4]);
  southView.setAttribute('aria-pressed',String(south));
  aerial=enabled;
  if(enabled){resetJoystick();aerialScale=south?.64:1;aerialHeading=south?-1.83:initialHeading;}
  viewport.classList.toggle('is-aerial',enabled);
  libraryLabel.hidden=!enabled;
  if(!enabled)for(const {el} of labels)el.hidden=true;
  camera.near=enabled?22:.13;
  camera.updateProjectionMatrix();
  aerialButton.setAttribute('aria-pressed',String(enabled));
  aerialButton.textContent=enabled?'返回步行视角':'全校鸟瞰';
  cameraReady=false;
}
function jumpTo(id){
  exitRoom();
  stopTour();
  const stop=routeById.get(id);
  [yaw,elevation,distance]=stop.camera;
  player.teleport(stop.x,stop.z,yaw+Math.PI);
  setAerial(false);
  status.textContent='已到达'+stop.name;
  updateStop();
}
function toggleTour(){
  if(guide>=0){stopTour('已暂停自动导览');return;}
  currentTour=tours[tourSelect.value];
  jumpTo(currentTour.start);
  guide=0;
  tourButton.textContent='暂停导览';
  tourButton.setAttribute('aria-pressed','true');
  status.textContent='正在步行前往'+routeById.get(currentTour.end).name;
  player.setMoveGoal(...currentTour.points[0]);
}
function updateTour(){
  if(guide<0)return;
  const [x,z]=currentTour.points[guide];
  const remain=Math.hypot(x-player.position.x,z-player.position.z);
  if(remain>.72)return;
  guide++;
  if(guide===currentTour.points.length){
    const destination=routeById.get(currentTour.end);
    [yaw,elevation,distance]=destination.camera;
    stopTour('导览结束，已到达'+destination.name);
    return;
  }
  player.setMoveGoal(...currentTour.points[guide]);
}
function updateCamera(dt){
  const p=player.position;
  const pitch=aerial?(southAerial?.53:.81):elevation;
  let orbitDistance=distance;
  if(aerial){
    // Include perspective depth so the courts nearest the gate also fit on phones.
    const tangent=Math.tan(camera.fov*Math.PI/360);
    const extent=mapOutline.map(([x,z])=>{
      const dx=x-aerialFocus[0], dz=z-aerialFocus[1];
      const side=dx*Math.cos(aerialHeading)-dz*Math.sin(aerialHeading);
      const depth=dx*Math.sin(aerialHeading)+dz*Math.cos(aerialHeading);
      const halfHeight=Math.max(Math.abs(side)/camera.aspect,Math.abs(depth*Math.sin(pitch)));
      return depth*Math.cos(pitch)+(halfHeight+(depth<0?25:12))/tangent;
    });
    orbitDistance=Math.max(...extent)*aerialScale;
  }
  const horizontal=orbitDistance*Math.cos(pitch);
  const heading=aerial?aerialHeading:yaw;
  if(aerial)target.set(aerialFocus[0],0,aerialFocus[1]);
  else target.set(p.x,p.y+1.65,p.z-.9);
  desiredCamera.set(target.x+Math.sin(heading)*horizontal,target.y+Math.sin(pitch)*orbitDistance,
    target.z+Math.cos(heading)*horizontal);
  scene.fog.density=aerial?.00088:.0035;
  // Pull the camera forward if the requested position crosses a building.
  if(!aerial){
    origin.copy(target);
    ray.copy(desiredCamera).sub(origin);
    for(let i=2;i<=18;i++){
      const t=i/18;
      const x=origin.x+ray.x*t,z=origin.z+ray.z*t;
      if(world.isObstructed(x,z,.18)){
        desiredCamera.copy(origin).addScaledVector(ray,Math.max(.14,(i-2)/18));
        break;
      }
    }
  }
  const smoothing=cameraReady?1-Math.exp(-dt*13):1;
  camera.position.lerp(desiredCamera,smoothing);
  cameraTarget.lerp(target,smoothing);
  camera.lookAt(cameraTarget);
  if(aerial){
    camera.updateMatrixWorld();
    labelPoint.copy(libraryAnchor).project(camera);
    libraryLabel.hidden=labelPoint.z>1 || Math.abs(labelPoint.x)>.91 || Math.abs(labelPoint.y)>.86;
    libraryLabel.style.left=(50+50*labelPoint.x)+'%';
    libraryLabel.style.top=(50-50*labelPoint.y)+'%';
    const placed=libraryLabel.hidden?[]:[[labelPoint.x,labelPoint.y]];
    for(const {el,anchor} of labels){
      const {x,y,z}=labelPoint.copy(anchor).project(camera);
      el.hidden=z>1 || Math.abs(x)>.93 || Math.abs(y)>.91 ||
        placed.some(([a,b])=>Math.abs(a-x)*viewport.clientWidth<111 && Math.abs(b-y)*viewport.clientHeight<42);
      if(el.hidden)continue;
      placed.push([x,y]);
      el.style.left=(50+50*x)+'%';
      el.style.top=(50-50*y)+'%';
    }
  }
  movementCamera.position.set(Math.sin(yaw)*8,2,Math.cos(yaw)*8);
  movementCamera.lookAt(0,1,0);
  movementCamera.updateMatrixWorld();
  cameraReady=true;
  avatarShadow.position.set(p.x,world.getGroundY(p.x,p.z)+.123,p.z);
}
function drawMiniMap(){
  const w=map.width,h=map.height;
  const scale=Math.min((w-12)/300,(h-12)/388);
  const point=(x,z)=>{
    const [u,v]=toOverview(x,z);
    return [w*.5+u*scale,h*.5+v*scale];
  };
  mapCtx.clearRect(0,0,w,h);
  mapCtx.fillStyle='#eee9da';mapCtx.fillRect(0,0,w,h);
  function parcel(ring,color){
    mapCtx.beginPath();
    ring.forEach(([x,z],i)=>{const p=point(x,z);if(i)mapCtx.lineTo(...p);else mapCtx.moveTo(...p);});
    mapCtx.closePath();
    mapCtx.fillStyle=color;mapCtx.fill();
  }
  parcel(mapOutline,'#dce3c6');
  for(const path of mapPaths){
    mapCtx.beginPath();
    path.forEach(([x,z],i)=>i?mapCtx.lineTo(...point(x,z)):mapCtx.moveTo(...point(x,z)));
    mapCtx.strokeStyle='#fdfaf0';mapCtx.lineWidth=1.7;mapCtx.stroke();
  }
  mapPitches.forEach((p,i)=>parcel(p,i===0?'#75a870':'#619ca3'));
  mapBuildings.forEach((p,i)=>parcel(p,['hall','center','library'].includes(blocks[i].id)?'#b96c5d':'#ad9a85'));
  const tour=tours[tourSelect.value];
  const start=routeById.get(tour.start);
  mapCtx.beginPath();
  [[start.x,start.z],...tour.points].forEach(([x,z],i)=>{const p=point(x,z);if(i)mapCtx.lineTo(...p);else mapCtx.moveTo(...p);});
  mapCtx.strokeStyle='#8a5137';mapCtx.setLineDash([3,2]);mapCtx.lineWidth=1.35;mapCtx.stroke();mapCtx.setLineDash([]);
  route.forEach(stop=>{
    mapCtx.beginPath();mapCtx.arc(...point(stop.x,stop.z),2.1,0,Math.PI*2);
    mapCtx.fillStyle='#89644d';mapCtx.fill();
  });
  const [x,y]=point(player.position.x,player.position.z);
  mapCtx.beginPath();mapCtx.arc(x,y,4.1,0,Math.PI*2);
  mapCtx.fillStyle='#376b63';mapCtx.fill();mapCtx.strokeStyle='#fff8e9';mapCtx.lineWidth=2;mapCtx.stroke();
}
function resize(){
  const width=viewport.clientWidth,height=viewport.clientHeight;
  if(!width||!height)return;
  const touch=touchMode();
  languageRoot.classList.toggle('touch-mode',touch);
  const desiredRatio=Math.min(devicePixelRatio||1,touch?1.25:1.65);
  if(renderer.getPixelRatio()!==desiredRatio)renderer.setPixelRatio(desiredRatio);
  camera.aspect=width/height;
  camera.fov=camera.aspect<1
    ?clamp(2*Math.atan(Math.tan(49*Math.PI/360)/camera.aspect)*180/Math.PI,49,66)
    :49;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
}
function setKey(code,value){
  if(!movement.has(code))return;
  if(value)keys.add(code);
  else keys.delete(code);
  if(value&&guide>=0)stopTour('已切换为自由走动');
}
function clearKeys(){
  keys.clear();
  resetJoystick();
  resetLook();
}
window.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.altKey||event.metaKey)return;
  if(event.code==='Escape'&&visit){exitRoom();return;}
  if(event.target?.matches('select')||(event.target?.matches('input')&&event.code.startsWith('Arrow')))return;
  if(movement.has(event.code)){
    event.preventDefault();setKey(event.code,true);
  }
  if(event.code==='Escape')stopTour('已暂停自动导览');
});
window.addEventListener('keyup',event=>setKey(event.code,false));
const resetJoystick=bindJoystick(document.querySelector('#walk-stick'),document.querySelector('.stick-knob'),
  document.querySelector('#touch-run'),(x,y,magnitude,running)=>{
    joystick=[x,y,magnitude,running];
    if(visit)return;
    if(magnitude&&guide>=0)stopTour('已切换为自由走动');
    player.setTouchJoy(x,y,magnitude,running,magnitude>0);
  });
const resetLook=bindViewGestures(renderer.domElement,{
  onRotate(dx,dy){
    if(visit){visit.rotate(dx,dy);return;}
    if(aerial){aerialHeading-=dx*.0048;return;}
    yaw-=dx*.0062;
    elevation=clamp(elevation+dy*.0046,.12,.81);
  },
  onZoom(factor){
    if(visit){visit.zoom(factor);return;}
    if(aerial)aerialScale=clamp(aerialScale*factor,.48,1.24);
    else distance=clamp(distance*factor,4.6,25);
  }
});
window.addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});
touchMedia.addEventListener('change',()=>{clearKeys();resize();});
libraryLabel.addEventListener('click',()=>jumpTo('library'));
waypointButtons.forEach(button=>button.addEventListener('click',()=>jumpTo(button.dataset.stop)));
tourSelect.addEventListener('change',()=>stopTour('已选路线，可点击自动步行。'));
tourButton.addEventListener('click',toggleTour);
southView.addEventListener('click',()=>{exitRoom();setAerial(!southAerial,!southAerial);});
aerialButton.addEventListener('click',()=>{exitRoom();setAerial(!aerial);});
new ResizeObserver(resize).observe(viewport);
resize();
jumpTo('gate');
status.textContent='可以自由走动，或沿路线自动导览。';
let lastFrame=performance.now(),nextMap=0;
function animate(now){
  const dt=clamp((now-lastFrame)/1000,.001,.16);
  lastFrame=now;
  const steps=Math.ceil(dt/.028);
  if(visit){
    for(let i=0;i<steps;i++)visit.step(dt/steps,keys,joystick,camera.aspect);
    if(now>=nextMap){visit.draw(mapCtx,map.width,map.height);nextMap=now+50;}
    visit.room.update?.(now*.001);
    renderer.render(visit.room.scene,visit.camera);
    requestAnimationFrame(animate);
    return;
  }
  for(let i=0;i<steps;i++){
    updateTour();
    player.update(dt/steps,keys,movementCamera);
  }
  world.update(dt,now*.001,player.position);
  updateCamera(dt);
  updateStop();
  if(now>=nextMap){drawMiniMap();nextMap=now+50;}
  renderer.render(scene,camera);
  requestAnimationFrame(animate);
}
updateCamera(1);
renderer.render(scene,camera);
requestAnimationFrame(animate);
