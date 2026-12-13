import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { lectureRoom } from './lecture.js';
import { museumRoom } from './museum.js';

import { classroom, activityRoom } from './campus-rooms.js';
import {diningRoom} from './dining.js';

const museumSource='https://www.qj.gov.cn/html/2020/csmp_0417/83745.html';
export const rooms=[
  {id:'lecture',name:'紫光楼一楼 · 北侧阶梯教室',create:lectureRoom,stop:'hall',
    info:'座位排数与尺寸按照片估计。',
    source:'https://www.nudt.edu.cn/bkzs/rddt/zsdt/ed09108da269495ab495ffe9aff826ac.htm'},
  {id:'rixin',name:'日新楼 · 普通教室',create:()=>classroom(true),stop:'rixin',
    info:'参考两张日新楼照片，桌椅组合与排数为示意。',source:'https://www.douyin.com/note/7657105723579413467'},
  {id:'ziguang',name:'紫光楼 · 普通教室',create:()=>classroom(false),stop:'hall',
    info:'参考视频 00:45 的高窗、吊灯和墙裙。',source:'https://www.douyin.com/video/7700436480431010212'},
  {id:'dryer',name:'宿舍 · 活动室',create:activityRoom,stop:'dorm',
    info:'每层一间，按现状设置双镜和吹风机。视频 00:30 为早期布置。',source:'https://www.douyin.com/video/7679732363945670501'},
  {id:'dining',name:'食堂 · 一层',create:diningRoom,stop:'canteen',
    info:'木椅参考视频 01:40。一层分区为示意，沿主通道取餐，出口旁回收餐具。',source:'https://www.douyin.com/video/7700436480431010212'},
  {id:'cuan',name:'爨宝子碑展室',create:()=>museumRoom(false),stop:'heritage',
    info:'碑高 1.83 米。展室比例、彩绘和碑文为简化表现。',source:museumSource},
  {id:'alliance',name:'会盟碑亭',create:()=>museumRoom(true),stop:'heritage',
    info:'段氏与三十七部会盟碑高 1.25 米。亭身比例和周围植被为示意。',source:museumSource}
];

// Indoor movement uses its own coordinates. Never mix the survey's exterior
// footprint colliders with seats, individual steps or display cases.
export function createVisit(room){
  const camera=new THREE.PerspectiveCamera(66,1,.035,45);
  let yaw,pitch,zoom=1;
  const p=camera.position;
  function view(index){
    const v=room.views[index];
    yaw=v.yaw;pitch=v.pitch;zoom=1;
    p.set(v.x,room.ground(v.x,v.z)+1.57,v.z);
  }
  view(0);
  function step(dt,keys,[jx,jy,magnitude,run],aspect){
    const down=(a,b)=>Number(keys.has(a)||keys.has(b));
    const right=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+jx*magnitude;
    const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-jy*magnitude;
    const speed=run||down('ShiftLeft','ShiftRight')?4.3:2.35;
    const length=speed*dt/Math.max(1,Math.hypot(right,forward));
    const dx=(right*Math.cos(yaw)-forward*Math.sin(yaw))*length;
    const dz=(-forward*Math.cos(yaw)-right*Math.sin(yaw))*length;
    if(!room.blocked(p.x+dx,p.z))p.x+=dx;
    if(!room.blocked(p.x,p.z+dz))p.z+=dz;
    p.y=THREE.MathUtils.damp(p.y,room.ground(p.x,p.z)+1.57,18,dt);
    camera.rotation.set(-pitch,yaw,0,'YXZ');
    const fov=THREE.MathUtils.clamp((aspect<1?81:63)*zoom,36,90);
    if(camera.aspect!==aspect||camera.fov!==fov){
      camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();
    }
  }
  function draw(ctx,w,h){
    const scale=Math.min((w-14)/room.width,(h-14)/room.depth);
    ctx.save();
    ctx.fillStyle='#f5efdf';ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);ctx.scale(scale,scale);
    ctx.fillStyle='#e1d6bc';
    ctx.fillRect(-room.width/2,-room.depth/2,room.width,room.depth);
    ctx.fillStyle='#987864';
    for(const o of room.obstacles)ctx.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d);
    ctx.translate(p.x,p.z);ctx.rotate(-yaw);ctx.scale(1/scale,1/scale);
    ctx.fillStyle='#175c50';ctx.strokeStyle='#fff';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  return {room,camera,step,draw,view,
    rotate(dx,dy){yaw-=dx*.005;pitch=THREE.MathUtils.clamp(pitch+dy*.005,-1.47,1.47);},
    zoom(factor){zoom=THREE.MathUtils.clamp(zoom*factor,.5,1.5);}
  };
}
