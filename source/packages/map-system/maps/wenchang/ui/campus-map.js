import { route } from '../gameplay/routes.js';
import { campusMapPadding, drawMiniMap, mapProjection } from './minimap.js';

const groups = {
  teaching: ['教学', { hall: ['主楼','阶梯教室'], rixin: ['教室','日新'], art: ['艺术教室'], library: ['借书','阅览室'] }],
  living: ['生活', { dorm: ['寝室','宿舍活动室'], canteen: ['餐厅','饭堂'], gate: ['正门','校门','建设路'], south: ['校门','文昌街'], stairs: ['台阶'] }],
  sports: ['运动', { field: ['操场','跑道','足球场','运动场'], stand: ['看台','主席台'] }],
  culture: ['文化', { heritage: ['博物馆','爨园','爨宝子碑','会盟碑'], statue: ['孔子'], center: ['活动中心','紫薇花'], mingyue: ['亭子'], plaza: ['广场'] }],
};
const categories=new Map();
for(const [category,[label,places]] of Object.entries(groups)){
  for(const [id,aliases] of Object.entries(places)) categories.set(id,{category,label,aliases});
}
const places=route.map(stop=>({...stop,...categories.get(stop.id)}));
const normalize=value=>value.normalize('NFKC').toLowerCase().trim();

export function searchCampusPlaces(query,category='all'){
  const terms=normalize(query).split(/\s+/).filter(Boolean);
  return places.filter(place=>{
    if(category!=='all'&&place.category!==category)return false;
    const words=[place.name,place.label,...(place.aliases??[])].map(normalize);
    return terms.every(term=>words.some(word=>word.includes(term)));
  });
}

export function bindCampusMap(dialog,trigger,{snapshot,beforeOpen,jumpTo}){
  const search=dialog.querySelector('input');
  const filters=dialog.querySelector('.campus-map-filters');
  const results=dialog.querySelector('.campus-map-results');
  const empty=dialog.querySelector('.campus-map-empty');
  const pins=dialog.querySelector('.campus-map-pins');
  const heading=dialog.querySelector('.campus-map-selection h3');
  const description=dialog.querySelector('.campus-map-selection p');
  const go=dialog.querySelector('.campus-map-go');
  const canvas=dialog.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const project=mapProjection(canvas.width,canvas.height,campusMapPadding(true));
  const markers=new Map();
  let category='all', selected=null;

  function button(text,className){
    const element=document.createElement('button');
    element.type='button';
    element.className=className;
    element.textContent=text;
    return element;
  }

  function select(place){
    selected=place;
    heading.textContent=place?.name??'选择一个地点';
    description.textContent=place?.description??'';
    go.disabled=!place;
    for(const element of [...markers.values(),...results.querySelectorAll('button')]){
      element.setAttribute('aria-pressed',String(element.dataset.place===place?.id));
    }
  }

  function refresh(){
    const visible=searchCampusPlaces(search.value,category);
    const ids=new Set(visible.map(place=>place.id));
    results.replaceChildren();
    empty.hidden=visible.length>0;
    for(const [id,element] of markers)element.hidden=!ids.has(id);
    for(const place of visible){
      const element=button(place.name,'campus-map-result');
      element.dataset.place=place.id;
      element.onclick=()=>select(place);
      const item=document.createElement('li');
      item.append(element);
      results.append(item);
    }
    select(visible.find(place=>place.id===selected?.id)??visible[0]??null);
  }

  for(const place of places){
    const [x,y]=project(place.x,place.z);
    const marker=button('','campus-map-pin');
    marker.dataset.place=place.id;
    marker.style.left=`${x/canvas.width*100}%`;
    marker.style.top=`${y/canvas.height*100}%`;
    marker.setAttribute('aria-label',place.name);
    marker.title=place.name;
    marker.onclick=()=>select(place);
    markers.set(place.id,marker);
    pins.append(marker);
  }
  for(const [id,label] of [['all','全部'],...Object.entries(groups).map(([key,[label]])=>[key,label])]){
    const element=button(label,'campus-map-filter');
    element.dataset.category=id;
    element.onclick=()=>{
      category=id;
      for(const item of filters.children)item.setAttribute('aria-pressed',String(item===element));
      refresh();
    };
    filters.append(element);
  }
  search.addEventListener('input',refresh);
  trigger.addEventListener('click',()=>{
    beforeOpen();
    const { position, facing, tourId }=snapshot();
    drawMiniMap(ctx,position,tourId,{facing,expanded:true});
    selected=places.reduce((best,place)=>Math.hypot(place.x-position.x,place.z-position.z)<Math.hypot(best.x-position.x,best.z-position.z)?place:best);
    search.value='';
    filters.firstElementChild.click();
    dialog.showModal();
    dialog.querySelector('form button').focus({preventScroll:true});
  });
  go.addEventListener('click',()=>{
    if(!selected)return;
    dialog.close();
    jumpTo(selected.id);
  });
}
