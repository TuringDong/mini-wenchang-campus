import { projection } from '../map/projection.js';
import { categories } from '../map/places.js';
import { disk, drawPath, playerMarker, fitCanvas } from '../map/overlay.js';
import { glyph } from '../map/icons.js';
import { lengthOf } from '../map/routing.js';

// The radar crops the cached orthographic map. Moving the player never
// triggers a second render of the campus.
export function drawMiniMap(canvas,survey,places,player,yaw,path,preview){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ctx=fitCanvas(canvas,w,h);
  const view=projection({...player.position,w,h,scale:w/116});
  ctx.fillStyle='#dbe7dd';ctx.fillRect(0,0,w,h);
  survey.flat(ctx,view);
  ctx.fillStyle='#f4f8e931';ctx.fillRect(0,0,w,h);
  const small=w<125;
  const r=small?6:8;
  for(const place of places){
    if(!place.stop&&place.category!=='pin')continue;
    const {x,z}=place.anchor;
    const [u,v]=view.point(x,z);
    if(u<r||u>w-r||v<r||v>h-r||Math.hypot(u-w/2,v-h/2)<r+9)continue;
    disk(ctx,u,v,r,categories[place.category][1],'white',1.4);
    glyph(ctx,place.category,u,v,r*1.42);
  }
  drawPath(ctx,view,path,true,preview);
  playerMarker(ctx,view,player,yaw,small?7.5:10);
  if(path?.length&&!preview){
    const label=Math.round(lengthOf(path))+' m';
    ctx.font='bold 11px system-ui';ctx.textAlign='center';
    ctx.fillStyle='#14362ee6';ctx.beginPath();ctx.roundRect(3,h-21,50,18,8);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(label,28,h-8);
  }
}
