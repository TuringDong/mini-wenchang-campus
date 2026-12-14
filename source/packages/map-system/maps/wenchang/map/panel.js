import { icon } from './icons.js';
import { categories } from './places.js';
import { distance, lengthOf, tourPath } from './routing.js';
import { route,tours } from '../gameplay/routes.js';

const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const tool=(key,label,symbol=key)=>`<button type="button" data-action="${key}" aria-label="${label}" title="${label}">${icon(symbol,20)}</button>`;
const kind=p=>`<i style="background:${categories[p.category][1]}">${icon(p.category,17)}</i>`;
export const routeName=id=>{
  const t=tours[id], name=k=>route.find(p=>p.id===k).name;
  return name(t.start)+' → '+name(t.end);
};
export function createPanel(){
  const dialog=document.createElement('dialog');
  dialog.className='atlas';
  dialog.setAttribute('aria-label','文昌校园地图');
  dialog.innerHTML=`
    <div class="atlas-head">
      <div class="atlas-brand">${icon('map',25)}<strong>文昌校园</strong><small>校园地图</small></div>
      <div class="atlas-tabs">
        <button data-tab="room" hidden>${icon('room')}室内</button>
        <button data-tab="places">${icon('pin')}地点</button>
        <button data-tab="tours">${icon('route')}路线</button>
      </div>
      <div class="atlas-close">${tool('close','关闭地图 (Esc)')}</div>
    </div>
    <div class="atlas-stage">
      <canvas class="atlas-base" aria-hidden="true"></canvas>
      <canvas class="atlas-art" tabindex="0" aria-label="校园全图，可拖动缩放。方向键平移，加减号缩放，地点列表可选择目的地。"></canvas>
      <div class="atlas-mode">
        <button data-action="flat">${icon('map',16)}平面</button>
        <button data-action="tilt">${icon('cube',16)}沙盘</button>
      </div>
      <div class="atlas-tools">
        ${tool('layers','地图图层')}${tool('pin','放置标记')}${tool('rotate','旋转沙盘 45°')}
      </div>
      <div class="atlas-layers" hidden>
        <strong>地图图层</strong>
        <label><input type="checkbox" checked data-layer="names">地点名称</label>
        <label><input type="checkbox" checked data-layer="icons">分类图标</label>
        <label><input type="checkbox" checked data-layer="route">路线</label>
        <label><input type="checkbox" data-layer="survey">校对 · 碰撞与路网</label>
      </div>
      <div class="atlas-dock">
        ${tool('locate','定位到我')}${tool('home','恢复全景')}${tool('plus','放大')}${tool('minus','缩小')}
      </div>
      <div class="atlas-scale"></div>
      <div class="atlas-tip">拖动平移 · 滚轮缩放 · 点击地点查看详情</div>
      <div class="atlas-readout" hidden></div>
      <div class="atlas-note" role="status" hidden></div>
    </div>
    <div class="atlas-floor" hidden><canvas aria-label="室内障碍物和观察位置"></canvas></div>
    <div class="atlas-side">
      <div class="atlas-browse">
        <div class="atlas-query">${icon('search')}<input type="search" placeholder="搜索地点、室内空间" aria-label="搜索地点、室内空间"></div>
        <div class="atlas-filters">${Object.entries(categories).map(([id,[label]])=>
          `<button data-filter="${id}">${label}</button>`).join('')}</div>
      </div>
      <button class="atlas-fold" data-action="fold"></button>
      <div class="atlas-list"></div>
      <div class="atlas-progress"></div>
    </div>`;
  document.body.append(dialog);
  return dialog;
}

export function listItems(places,player,visited){
  return places.map(p=>`<button class="atlas-item" data-place="${safe(p.id).replaceAll('"','&quot;')}">${kind(p)}
    <span>${safe(p.name)}${p.rooms.length?icon('room',15):''}${visited.has(p.id)?icon('ok',14):''}</span>
    <small>${Math.round(distance(player.position,p.stop||p.anchor))} m</small>${icon('next',15)}</button>`).join('')||
    '<p class="atlas-empty">没有匹配地点，试试其他分类或名称</p>';
}
export function tourItems(id){
  return Object.keys(tours).map(key=>`<button class="atlas-item" data-tour="${key}" aria-pressed="${id===key}">
    ${icon('route',18)}<span>${routeName(key)}</span><small>${Math.round(lengthOf(tourPath(key)))} m</small></button>`).join('')+
    `<p class="atlas-empty">预览路线后，可从该路线的起点出发。</p>
     <button class="atlas-primary" data-action="tour">${icon('nav')}从起点自动走</button>`;
}

export function details(p,trip,visited,preview){
  const {stop,block,rooms}=p;
  const distanceText=preview?'步行约 '+Math.round(lengthOf(preview))+' m':'没有可用步行路线';
  const near=preview&&lengthOf(preview)<1;
  const valid=stop&&preview&&distance(stop,preview.at(-1))<.01;
  return `<button class="atlas-back" data-action="back">${icon('back')}地点列表</button>
    <div class="atlas-photo"><canvas aria-label="地点外景"></canvas></div>
    <div class="atlas-place">${kind(p)}<h2>${safe(p.name)}</h2>${visited.has(p.id)?'<small>已到访</small>':''}</div>
    ${p.category==='pin'?'<form class="atlas-rename"><input maxlength="16" required aria-label="标记名称"><button>保存名称</button></form>':''}
    <p class="atlas-desc">${safe(stop?.description||block?.description||
      (p.category==='pin'?'自定义地点，保存在当前浏览器。':'按建筑轮廓定位，路线终点在建筑外侧。'))}</p>
    <div class="atlas-metric">${icon('route',16)}${near?'已在附近':distanceText}
      ${preview&&!near?'<button data-action="fit">查看全程</button>':''}
    </div>
    <div class="atlas-actions">
      ${trip?.id===p.id?'<button class="atlas-primary" data-action="cancel">结束导航</button>':
      `<button class="atlas-primary" data-action="guide" ${!preview||near?'disabled':''}>${icon('nav',16)}步行导航</button>`}
      ${valid?'<button data-action="jump">直接前往</button>':''}
      ${p.category==='pin'?'<button data-action="delete">删除标记</button>':''}
    </div>
    ${rooms.length?`<h3>室内参观 · ${rooms.length}</h3>${rooms.map(r=>
      `<button class="atlas-item" data-visit="${r.id}">${icon('room')}<span>${safe(r.name)}</span>${icon('next')}</button>`).join('')}`:''}`;
}
