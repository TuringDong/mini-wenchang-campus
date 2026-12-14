import { aerialHeading } from '../core/plan.js';
import { drawMiniMap } from '../ui/minimap.js';
import { route } from '../gameplay/routes.js';
import { createPlanner, distance, tourPath } from './routing.js';
import { createPlaces, destination } from './places.js';
import { createTrail } from './trail.js';
import { createJourney } from './journey.js';
import { createRoomPlan } from './room.js';
import { createPanel, details, listItems, tourItems } from './panel.js';
import { createChart } from './chart.js';
import { createSurvey } from './survey.js';
import { projection } from './projection.js';
import { icon } from './icons.js';

const storageKey='wenchang.atlas.v1';
function load(){
  try{return JSON.parse(localStorage.getItem(storageKey))||{};}catch{return {};}
}

export function createAtlas(options){
  const {player,world,rooms,stopTour,tourSelect,openRoom,jumpTo,clearKeys,
    toggleTour,exitRoom,setAerial,status,faceStop,map,resize}=options;
  const dialog=createPanel(),$=s=>dialog.querySelector(s);
  const list=$('.atlas-list'),search=$('input[type=search]'),note=$('.atlas-note');
  const floor=createRoomPlan(dialog,close);
  let currentVisit;
  const trail=createTrail(options.scene,world);
  const survey=createSurvey({...options,trail:trail.mesh});
  const planner=createPlanner(world);
  const trip=createJourney(planner,player,document.querySelector('.map-trip'),status,faceStop);
  const places=createPlaces(rooms);
  const saved=load();
  const visited=new Set(route.filter(p=>Array.isArray(saved.visited)&&saved.visited.includes(p.id)).map(p=>p.id));
  const pins=[];
  const state={tab:'places',tilted:false,layers:{names:true,icons:true,route:true,survey:false},
    selected:null,yaw:0,visited,pinning:false,visible:[],path:null};
  let filter='all',tourId,preview,notice,baked=false;
  const chart=createChart(dialog,survey,world,player,state,choose,drop);
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify({visited:[...visited],pins:pins.map(({index,anchor,name})=>({index,...anchor,name}))}));}
    catch{/* Local files and private windows may deny storage. Keep session state. */}
  }
  function addPin({x,z,index,name}){
    if(!Number.isSafeInteger(index)||index<=0||pins.some(p=>p.index===index)){
      index=1+Math.max(0,...pins.map(p=>p.index));
    }
    const label=typeof name==='string'&&name.trim()?name.trim().slice(0,16):'标记 '+index;
    const p={index,id:'pin-'+index,name:label,anchor:{x,z},category:'pin',rooms:[]};
    pins.push(p);return p;
  }
  if(Array.isArray(saved.pins)){
    for(const p of saved.pins.slice(0,30)){
      if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&!planner.blocked(p.x,p.z))addPin(p);
    }
  }
  function tell(text,sticky=false){
    clearTimeout(notice);note.textContent=text;note.hidden=!text;
    if(!sticky)notice=setTimeout(()=>note.hidden=true,2400);
  }
  function pinMode(on){
    state.pinning=on;
    $('[data-action=pin]').setAttribute('aria-pressed',on);
    $('.atlas-art').style.cursor=on?'crosshair':'grab';
    tell(on?'点选校园内可通行的空地':'',true);
  }
  function drop(p){
    if(pins.length>=30){pinMode(false);tell('已保存 30 个标记，请先删除一个。');return;}
    if(planner.blocked(p.x,p.z)){tell('这里无法通行，请点选附近空地。',true);return;}
    pinMode(false);const pin=addPin(p);save();choose(pin);
  }
  function filters(){
    const query=search.value.trim().toLowerCase();
    return [...pins,...places].filter(p=>
      (filter==='all'||p.category===filter||(filter==='room'&&p.rooms.length))&&
      [p.name,p.stop?.name,p.id,...p.rooms.map(r=>r.name)].some(s=>s?.toLowerCase().includes(query)));
  }
  function fold(on){
    dialog.classList.toggle('atlas-folded',on);
    const button=$('.atlas-fold');
    button.hidden=!!state.selected||state.tab==='tours';
    button.textContent=on?'展开地点列表 · '+state.visible.length+'　｜　足迹 '+visited.size+'/'+route.length:'收起地点列表';
    button.setAttribute('aria-expanded',!on);
  }
  function pressed(){
    for(const b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===state.tab);
    for(const b of dialog.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',b.dataset.filter===filter);
    $('[data-action=tilt]').setAttribute('aria-pressed',state.tilted);
    $('[data-action=flat]').setAttribute('aria-pressed',!state.tilted);
    $('[data-action=rotate]').hidden=!state.tilted;
  }
  function photo(p){
    const canvas=$('.atlas-photo canvas');
    if(!canvas)return;
    const {x,z}=p.anchor;
    const span=p.ring?Math.max(38,...p.ring.map(([u,v])=>2.2*Math.hypot(u-x,v-z))):48;
    const heading=p.stop?.camera[0]??aerialHeading;
    const offset=(p.block?.height||0)*.5;
    survey.capture(projection({x:x-Math.sin(heading)*offset,z:z-Math.cos(heading)*offset,
      w:516,h:300,scale:516/span,pitch:.77,heading}),canvas,1);
  }
  function render(){
    floor.hide();$('.atlas-stage').hidden=false;
    const selected=state.selected, touring=state.tab==='tours';
    state.visible=touring?[...places]:selected?[selected]:filters();
    state.pickable=selected?[...places,...pins]:state.visible;
    state.path=touring?tourPath(tourId):selected?preview:(trip.remaining()||state.guidePath);
    $('.atlas-browse').hidden=!!selected||touring;
    $('.atlas-progress').innerHTML=`地标足迹 <b>${visited.size} / ${route.length}</b>
      <progress aria-label="已到访的地标" value="${visited.size}" max="${route.length}"></progress>`;
    list.innerHTML=touring?tourItems(tourId):selected?details(selected,trip.active,visited,preview):
      listItems(state.visible,player,visited);
    if(selected?.category==='pin'){
      const form=$('.atlas-rename'),input=form.querySelector('input');
      input.value=selected.name;
      form.onsubmit=e=>{
        e.preventDefault();
        if(!input.value.trim()){input.value=selected.name;return;}
        selected.name=input.value.trim();save();render();tell('已更新标记名称');
      };
    }
    list.scrollTop=0;
    fold(dialog.classList.contains('atlas-folded'));
    pressed();
    if(selected)photo(selected);
    chart.redraw(false);
  }
  function choose(place){
    pinMode(false);
    state.tab='places';state.selected=place;fold(false);
    state.layers.route=true;$('[data-layer=route]').checked=true;
    const target=destination(place,planner.blocked);
    const {x,z}=player.position;
    preview=target&&planner.plan({x,z},target);
    render();
    if(preview&&distance(preview[0],target)>105&&!state.tilted){
      chart.showRoute(preview);
      $('[data-action=fit]').textContent='聚焦地点';
    }
    else chart.focus(place,place.category==='sport'?1.6:2.4);
  }
  function browse(tab='places'){
    pinMode(false);state.tab=tab;state.selected=null;
    if(tab==='tours'){
      state.layers.route=true;$('[data-layer=route]').checked=true;
      tourId=tourSelect.value;fold(false);
    }
    render();
    if(tab==='tours')chart.showRoute(state.path);
    else chart.action('home');
  }
  function ensureSurvey(){
    if(!baked){survey.bake();baked=true;}
  }
  function roomPlan(){
    state.tab='room';state.selected=null;fold(false);
    $('.atlas-stage').hidden=true;
    $('.atlas-browse').hidden=true;
    $('.atlas-fold').hidden=true;
    pressed();floor.show(currentVisit,list);
  }
  function open(visit,yaw,guidePath){
    if(dialog.open)return;
    clearKeys();ensureSurvey();state.yaw=yaw;
    currentVisit=visit;
    $('[data-tab=room]').hidden=!visit;
    dialog.showModal();
    search.value='';filter='all';state.guidePath=guidePath;fold(true);
    $('.atlas-layers').hidden=true;
    browse();chart.reset();
    if(visit){
      roomPlan();
      $('[data-tab=room]').focus({preventScroll:true});
    }else{
      if(state.path)chart.showRoute(state.path);
      $('.atlas-art').focus({preventScroll:true});
    }
  }
  function close(){
    dialog.close();floor.hide();currentVisit=null;clearKeys();resize();
  }
  function handleEscape(){
    if(!$('.atlas-layers').hidden){$('.atlas-layers').hidden=true;return;}
    if(state.pinning){pinMode(false);return;}
    close();
  }
  dialog.oncancel=e=>{e.preventDefault();handleEscape();};
  dialog.onkeydown=e=>{
    if(e.code==='KeyM'&&!e.target.matches('input')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      e.preventDefault();e.stopPropagation();if(!e.repeat)close();
    }
    if(e.key==='Enter'&&e.target===search&&state.visible.length)choose(state.visible[0]);
  };
  search.oninput=()=>{
    fold(false);render();
    if(state.visible.length===1)chart.focus(state.visible[0],1.75);
    else chart.action('home');
  };
  search.onfocus=()=>fold(false);
  dialog.onchange=e=>{
    const layer=e.target.dataset.layer;
    if(!layer)return;
    state.layers[layer]=e.target.checked;
    if(layer==='survey'){
      $('.atlas-readout').hidden=!state.layers.survey;
      $('.atlas-readout').textContent='红色 · 碰撞轮廓   蓝色 · 道路中心线';
      if(state.layers.survey&&state.tilted){chart.action('flat');pressed();}
    }
    chart.redraw(false);
  };
  dialog.onclick=e=>{
    const button=e.target.closest('button');
    const action=button?.dataset.action;
    if(action!=='layers'&&!e.target.closest('.atlas-layers'))$('.atlas-layers').hidden=true;
    if(!button)return;
    const {tab,place,filter:group,tour,visit}=button.dataset;
    if(tab==='room'){roomPlan();return;}
    if(tab){
      filter='all';search.value='';fold(tab==='places');browse(tab);
      if(tab==='places'&&currentVisit)choose(places.find(p=>p.id===currentVisit.entry.stop));
      return;
    }
    if(group){
      filter=group;fold(false);render();
      chart.action('home');return;
    }
    if(place){choose(state.visible.find(p=>p.id===place));return;}
    if(tour){tourId=tour;render();chart.showRoute(state.path);return;}
    if(visit){close();openRoom(rooms.find(r=>r.id===visit));return;}
    switch(action){
      case 'close':close();break;
      case 'fold':fold(!dialog.classList.contains('atlas-folded'));break;
      case 'layers':$('.atlas-layers').hidden=!$('.atlas-layers').hidden;break;
      case 'back':browse();break;
      case 'pin':
        if(state.tilted){chart.action('flat');pressed();}
        pinMode(!state.pinning);break;
      case 'jump':close();jumpTo(state.selected.stop.id,true);break;
      case 'delete':
        if(trip.active===state.selected)trip.stop('已结束导航');
        pins.splice(pins.indexOf(state.selected),1);save();browse();break;
      case 'fit':
        state.layers.route=true;$('[data-layer=route]').checked=true;
        if(button.textContent==='查看全程'){
          chart.showRoute(preview);button.textContent='聚焦地点';
        }else{
          chart.focus(state.selected);button.textContent='查看全程';
        }
        break;
      case 'cancel':trip.stop('已结束导航');render();break;
      case 'guide':
        if(!preview)return;
        close();exitRoom();stopTour();setAerial(false);
        trip.start(state.selected,preview);break;
      case 'tour':
        close();exitRoom();stopTour();tourSelect.value=tourId;toggleTour();break;
      default:
        if(action==='tilt'){
          pinMode(false);state.layers.survey=false;
          $('[data-layer=survey]').checked=false;$('.atlas-readout').hidden=true;
        }
        chart.action(action);pressed();
        if(action==='tilt'||action==='flat'){
          const fit=$('[data-action=fit]');
          if(fit)fit.textContent='查看全程';
        }
    }
  };
  function updateTrail(){trail.update(trip.remaining());}
  function mini(yaw,guidePath){
    ensureSurvey();
    for(const p of route){
      if(!visited.has(p.id)&&distance(player.position,p)<6){visited.add(p.id);save();}
    }
    const path=trip.remaining()||guidePath;
    drawMiniMap(map,survey,[...places,...pins],player,yaw,path||tourPath(tourSelect.value),!path);
  }
  const label=()=>icon('map',14)+'校园地图';
  const mapButton=document.querySelector('.map-card');
  mapButton.querySelector('span').innerHTML=label();
  document.querySelector('#map-open').innerHTML=icon('map',17)+'校园地图';
  return {open,mini,trip,updateTrail,get opened(){return dialog.open;},label};
}
