import { groundHeight, mapPaths } from '../core/plan.js';
import { polygon } from './survey.js';
import { categories } from './places.js';
import { screenHeading } from './projection.js';
import { glyph } from './icons.js';

export function fitCanvas(canvas,w,h){
  const ratio=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.lineJoin='round';ctx.lineCap='round';
  return ctx;
}
export function disk(ctx,x,y,r,fill,border,width=1){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  if(border){ctx.strokeStyle=border;ctx.lineWidth=width;ctx.stroke();}
}
function point(view,p){
  return view.point(p.x,p.z,groundHeight(p.x,p.z));
}
export function playerMarker(ctx,view,player,yaw,r=10){
  const [x,y]=point(view,player.position);
  const angle=heading=>screenHeading(view,heading);
  ctx.save();ctx.translate(x,y);
  const look=angle(yaw+Math.PI)-Math.PI/2;
  const light=ctx.createRadialGradient(0,0,1,0,0,r*4);
  light.addColorStop(0,'#0064ecad');light.addColorStop(1,'#0064ec00');
  ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r*4,look-.58,look+.58);ctx.fill();
  ctx.rotate(angle(player.facingYaw));ctx.scale(r/10,r/10);
  ctx.shadowColor='#04244696';ctx.shadowBlur=5;
  ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,9);ctx.lineTo(0,5);ctx.lineTo(-9,9);ctx.closePath();
  ctx.fillStyle='#146dec';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2.4;ctx.stroke();ctx.restore();
}
export function drawPath(ctx,view,path,mini=false,preview=false){
  if(!path?.length)return;
  const pts=path.map(p=>point(view,p));
  ctx.save();ctx.beginPath();
  pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle='#fffdf2';ctx.lineWidth=mini?5:7;ctx.stroke();
  ctx.strokeStyle=preview?'#9a5933':'#0675ec';ctx.lineWidth=mini?2.8:4.4;
  if(preview)ctx.setLineDash([6,4]);
  ctx.stroke();ctx.setLineDash([]);
  let after=22;
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i-1],dx=pts[i][0]-x,dy=pts[i][1]-y,len=Math.hypot(dx,dy);
    for(;after<len;after+=mini?38:56){
      ctx.save();ctx.translate(x+dx*after/len,y+dy*after/len);ctx.rotate(Math.atan2(dy,dx));
      ctx.beginPath();ctx.moveTo(-2,-2.5);ctx.lineTo(1,0);ctx.lineTo(-2,2.5);
      ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();
    }
    after-=len;
  }
  const [x,y]=pts.at(-1);
  if(!mini){
    disk(ctx,...pts[0],4,'#295b50','white',2);
    disk(ctx,x,y,10,'#d35530','white',2);glyph(ctx,'flag',x,y,13);
  }else{
    // Clip the first exiting segment, not the straight line to a distant
    // destination. The edge indicator then points down the correct road.
    const fits=([x,y])=>x>=10&&x<=view.w-10&&y>=10&&y<=view.h-10;
    if(fits([x,y])){
      disk(ctx,x,y,7,'#cb4823','#fff',1.5);glyph(ctx,'flag',x,y,10);
    }else if(!preview){
      const i=pts.findIndex(p=>!fits(p));
      if(i>0){
        const [a,b]=pts[i-1],dx=pts[i][0]-a,dy=pts[i][1]-b;
        const t=Math.min(dx?((dx>0?view.w-10:10)-a)/dx:Infinity,
          dy?((dy>0?view.h-10:10)-b)/dy:Infinity);
        ctx.translate(a+dx*t,b+dy*t);ctx.rotate(Math.atan2(dy,dx));
        disk(ctx,0,0,7,'#0667d7','#fff',1.5);glyph(ctx,'next',0,0,12);
      }
    }
  }
  ctx.restore();
}
export function drawSurvey(ctx,view,world){
  ctx.save();
  ctx.fillStyle='#d7453e59';ctx.strokeStyle='#a11b17';ctx.lineWidth=1;
  for(const ring of world.footprints){
    polygon(ctx,view,ring);ctx.fill();ctx.stroke();
  }
  ctx.setLineDash([4,3]);ctx.strokeStyle='#0266ef';ctx.lineWidth=1.6;
  for(const path of mapPaths){
    ctx.beginPath();
    path.forEach(([x,z],i)=>i?ctx.lineTo(...view.point(x,z)):ctx.moveTo(...view.point(x,z)));
    ctx.stroke();
  }
  ctx.restore();
}
export function footprint(ctx,view,p){
  if(!p?.ring)return;
  const y=p.block?.height||0;
  const height=y+groundHeight(p.anchor.x,p.anchor.z);
  if(y&&view.pitch<Math.PI/2){
    p.ring.forEach(([x,z],i)=>{
      const [a,b]=p.ring[(i+1)%p.ring.length];
      ctx.beginPath();ctx.moveTo(...view.point(x,z));ctx.lineTo(...view.point(x,z,height));
      ctx.lineTo(...view.point(a,b,height));ctx.lineTo(...view.point(a,b));
      ctx.fillStyle='#ffb72c50';ctx.fill();
    });
  }
  polygon(ctx,view,p.ring,height);ctx.fillStyle='#ffbf4960';ctx.fill();
  ctx.strokeStyle='white';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#b35415';ctx.lineWidth=2.6;ctx.stroke();
}

export function drawPlaces(ctx,view,places,{selected,hover,visited,showNames,showIcons,player}){
  const {w,h}=view;
  const small=w<540||h<470;
  const at=point(view,player.position);
  const taken=[[at[0]-13,at[1]-13,26,26]],hits=[];
  if(small)taken.push([0,0,148,58],[w-134,0,134,58],[w-162,h-62,162,62]);
  const order=p=>p===selected?0:p===hover?1:p.category==='pin'?2:p.stop?3:4;
  const sorted=[...places].sort((a,b)=>order(a)-order(b));
  for(const p of sorted){
    const active=p===selected||p===hover||p.category==='pin';
    if(!showIcons&&!showNames&&!active)continue;
    const {x,z}=p.anchor;
    const [u,v]=view.point(x,z,groundHeight(x,z)+(p.block?.height||0));
    if(u<-10||v<-10||u>w+10||v>h+10)continue;
    const size=small?11:13;
    ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';
    const width=Math.ceil(ctx.measureText(p.name).width)+(showIcons||active?33:16);
    const height=small?23:27;
    const color=categories[p.category][1];
    const options=[[u-width/2,v-height/2],[u-width/2,v-height-12],
      [u-width/2,v+12],[u+12,v-height/2],[u-width-12,v-height/2],[u+13,v-height-12],[u+13,v+12],
      [u-width-13,v+12],[u-width-13,v-height-12],[u+18,v-height/2],[u-width-18,v-height/2]];
    const room=([a,b])=>a>3&&b>3&&a+width<w-3&&b+height<h-3&&
      !taken.some(([i,j,m,n])=>a<i+m+3&&a+width+3>i&&b<j+n+3&&b+height+3>j);
    const pos=(showNames||active)&&(options.find(room)||(active?options[0]:null));
    if(!pos){
      if(!showIcons||taken.some(([i,j,m,n])=>u>i-6&&u<i+m+6&&v>j-6&&v<j+n+6))continue;
      const r=small?7:9;
      disk(ctx,u,v,r,color,'#fff',1.5);glyph(ctx,p.category,u,v,r*1.35);
      hits.push({p,rect:[u-r,v-r,2*r,2*r]});taken.push(hits.at(-1).rect);
      continue;
    }
    const [a,b]=pos;
    if(pos!==options[0]){
      ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();
      ctx.moveTo(u,v);ctx.lineTo(a+width/2,b+height/2);ctx.stroke();
      disk(ctx,u,v,3,color,'white');
    }
    ctx.save();ctx.shadowColor='#19392f44';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
    ctx.fillStyle=active?'#153d36':'#fffef8f5';
    ctx.beginPath();ctx.roundRect(a,b,width,height,height/2);ctx.fill();ctx.restore();
    if(showIcons||active){
      disk(ctx,a+13,b+height/2,9,color);
      glyph(ctx,p.category,a+13,b+height/2,13);
    }
    ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillStyle=active?'#fff':'#193b32';
    ctx.fillText(p.name,a+(showIcons||active?25:8),b+height/2+.5);
    if(visited.has(p.id)){
      disk(ctx,a+width-2,b+2,5.5,'#25765a','#fff');glyph(ctx,'ok',a+width-2,b+2,9);
    }
    const rect=[a,b,width,height];hits.push({p,rect});taken.push(rect);
  }
  return hits;
}
