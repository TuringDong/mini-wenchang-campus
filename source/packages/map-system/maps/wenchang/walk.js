import * as THREE from '../../../../vendor/three/build/three.module.js';
import { toLocal, aerialHeading as initialHeading } from './core/plan.js';
import { createCameraUpdater } from './gameplay/camera.js';
import { createTour, nearestStop } from './gameplay/navigation.js';
import { createAtlas } from './map/index.js';
import { createLabels } from './ui/hud.js';
import { PlayerController } from '../../../avatar-studio/src/character.js';
import { buildWenchangWorld, route } from './wenchang-world.js';
import { bindJoystick, bindViewGestures } from './gameplay/touch-controls.js';
import { wearWenchangUniform } from './gameplay/uniform.js';
import { createVisit, rooms, finishControls } from './interiors/index.js';

let aerialFocus=toLocal([69,4]),southAerial=false;
const southView=document.querySelector('#south-view');
const viewport=document.querySelector('.viewport');
const labels=createLabels(viewport,jumpTo);
const status=document.querySelector('#game-status');
const stageName=document.querySelector('#stage-name');
const stageText=document.querySelector('#stage-text');
const tourButton=document.querySelector('#tour-button');
const tourSelect=document.querySelector('#tour-route');
const aerialButton=document.querySelector('#aerial-button');
const map=document.querySelector('#minimap');
const mapCtx=map.getContext('2d');
const waypointButtons=[...document.querySelectorAll('[data-stop]')];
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
let activeStop=null;
let landing=0;
let reset=true,aerialScale=1,aerialHeading=initialHeading;
const moveCamera=createCameraUpdater({camera,movementCamera,scene,world,player,avatarShadow});
function updateCamera(dt){
  if(landing>0)landing=Math.max(0,landing-dt/1.05);
  moveCamera(dt,{yaw,elevation,distance,aerial,southAerial,aerialFocus,aerialHeading,aerialScale,reset,landing});
  reset=false;
  if(aerial){
    camera.updateMatrixWorld();
    labels.project(camera);
  }
}
function faceStop(stop){
  [yaw,elevation,distance]=stop.camera;
}
const { stopTour, toggleTour, updateTour, isGuiding, remainingTour }=createTour({
  player, tourButton, tourSelect, status, jumpTo, faceStop
});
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
  atlas.trip.stop();
  map.width=264;map.height=224;
  mapCtx.setTransform(1,0,0,1,0,0);
  stopTour();
  clearKeys();
  setAerial(false);
  visit?.room.dispose();
  visit=createVisit(entry.create());
  visit.entry=entry;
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
  mapLabel.innerHTML=atlas.label();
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

function updateStop(){
  const stop=nearestStop(player.position);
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
function setAerial(enabled,south=false){
  landing=0;
  southAerial=south;
  aerialFocus=south?toLocal([24,38]):toLocal([69,4]);
  southView.setAttribute('aria-pressed',String(south));
  aerial=enabled;
  if(enabled){resetJoystick();aerialScale=south?.64:1;aerialHeading=south?-1.83:initialHeading;}
  viewport.classList.toggle('is-aerial',enabled);
  labels.show(enabled);
  camera.near=enabled?22:.13;
  camera.updateProjectionMatrix();
  aerialButton.setAttribute('aria-pressed',String(enabled));
  aerialButton.textContent=enabled?'返回步行视角':'全校鸟瞰';
  reset=true;
}
function jumpTo(id,fromMap=false){
  atlas.trip.stop();
  exitRoom();
  stopTour();
  const stop=route.find(item=>item.id===id);
  faceStop(stop);
  player.teleport(stop.x,stop.z,yaw+Math.PI);
  setAerial(false);
  if(fromMap&&!matchMedia('(prefers-reduced-motion: reduce)').matches)landing=1;
  status.textContent='已到达'+stop.name;
  updateStop();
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
  if(value){landing=0;keys.add(code);atlas.trip.manual();}
  else keys.delete(code);
  if(value&&isGuiding())stopTour('已切换为自由走动');
}
function clearKeys(){
  keys.clear();
  resetJoystick();
  resetLook();
}
window.addEventListener('keydown',event=>{
  if(atlas.opened||event.ctrlKey||event.altKey||event.metaKey)return;
  if(event.code==='KeyM'&&!event.repeat){event.preventDefault();showAtlas();return;}
  if(event.code==='Escape'&&atlas.trip.active){atlas.trip.stop('已结束地图导航');return;}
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
    if(magnitude){landing=0;atlas.trip.manual();}
    if(magnitude&&isGuiding())stopTour('已切换为自由走动');
    player.setTouchJoy(x,y,magnitude,running,magnitude>0);
  });
const resetLook=bindViewGestures(renderer.domElement,{
  onRotate(dx,dy){
    landing=0;atlas.trip.freeLook();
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
const atlas=createAtlas({player,world,scene,renderer,avatarShadow,touchMode,rooms,
  stopTour,tourSelect,openRoom,jumpTo,clearKeys,toggleTour,exitRoom,setAerial,status,faceStop,map,resize});
function showAtlas(){atlas.open(visit,yaw,remainingTour());}
document.querySelector('.map-card').onclick=showAtlas;
document.querySelector('#map-open').onclick=showAtlas;
window.addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});
touchMedia.addEventListener('change',()=>{clearKeys();resize();});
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
  if(atlas.opened){requestAnimationFrame(animate);return;}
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
    atlas.trip.step(dt/steps);
    updateTour();
    player.update(dt/steps,keys,movementCamera);
  }
  world.update(dt,now*.001,player.position);
  if(!aerial)yaw=atlas.trip.follow(yaw,dt);
  atlas.updateTrail();
  updateCamera(dt);
  updateStop();
  if(now>=nextMap&&!aerial){atlas.mini(yaw,remainingTour());nextMap=now+50;}
  renderer.render(scene,camera);
  requestAnimationFrame(animate);
}
updateCamera(1);
renderer.render(scene,camera);
requestAnimationFrame(animate);
