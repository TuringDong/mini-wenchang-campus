import { distance, lengthOf } from './routing.js';

// Manual movement takes over immediately. Recompute from the player's
// current position when the player deviates from the remaining route.
export function createJourney(planner,player,banner,status,faceStop){
  let active=null,automatic=false,points=[],cooldown=0,stuck=0,retries=0;
  let lastDistance=Infinity,lastPlanFrom,lookFree=0;
  const label=banner.querySelector('span');
  function stop(message){
    if(!active)return;
    if(automatic)player.clearMoveGoal();
    active=null;points=[];automatic=false;
    banner.hidden=true;
    if(message)status.textContent=message;
  }
  function refresh(){
    if(!active)return;
    control.textContent=automatic?'手动':'继续';
    label.textContent=(automatic?'自动 · ':'')+active.name+'  '+Math.round(lengthOf(remaining()))+' m';
  }
  function remaining(){return points.length?[player.position,...points]:null;}
  function start(place,preview){
    stop();
    active=place;
    lastDistance=Infinity;lastPlanFrom={...preview[0]};
    points=preview.slice(1);
    automatic=true;cooldown=stuck=retries=lookFree=0;
    banner.hidden=false;
    status.textContent='步行前往'+place.name+'，手动移动可接管方向，Esc 结束导航。';
    refresh();
  }
  function manual(){
    if(!automatic)return;
    automatic=false;player.clearMoveGoal();lastPlanFrom={x:player.position.x,z:player.position.z};
    status.textContent='已切换为手动，沿小地图蓝线前往'+active.name+'。';
    refresh();
  }
  banner.querySelector('[data-end]').onclick=()=>stop('已结束导航');
  function step(dt){
    if(!active)return;
    lookFree=Math.max(0,lookFree-dt);
    const p=player.position,goal=points.at(-1);
    if(distance(p,goal)<(automatic ? .46 : 1.5)){
      if(automatic&&active.stop)faceStop(active.stop);
      stop('已到达'+active.name);return;
    }
    while(points.length>1&&distance(p,points[0])<.36)points.shift();
    cooldown-=dt;
    if(automatic){
      const next=points[0];
      if(player.moveGoal?.x!==next.x||player.moveGoal?.z!==next.z){
        player.setMoveGoal(next.x,next.z);
      }
    }
    if(cooldown<=0){
      cooldown=.4;
      if(automatic){
        const d=lengthOf(remaining());
        stuck=d<lastDistance-.1?0:stuck+.4;
        lastDistance=d;
      }
      if(stuck>1.2||(!automatic&&distance(p,lastPlanFrom)>3)){
        if(automatic&&++retries>2){stop('前方受阻，请移动到空地重新导航。');return;}
        const path=planner.plan({x:p.x,z:p.z},goal);
        if(path)points=path.slice(1);
        else{stop('当前位置没有可通行路线，请移至附近道路后再试。');return;}
        lastPlanFrom={x:p.x,z:p.z};lastDistance=Infinity;stuck=0;cooldown=automatic ? .4 : .8;
      }
      refresh();
    }
  }
  function resume(){
    if(!active||automatic)return;
    const path=planner.plan({x:player.position.x,z:player.position.z},points.at(-1));
    if(path)start(active,path);
    else stop('无法恢复导航，请重新选点。');
  }
  const control=banner.querySelector('[data-walk]');
  control.onclick=()=>automatic?manual():resume();
  // Look a few metres around bends. A drag gives the player temporary
  // camera control without interrupting the trip.
  function follow(yaw,dt){
    if(!automatic||lookFree>0)return yaw;
    const p=player.position;
    const next=points.find(q=>distance(p,q)>4)||points.at(-1);
    const diff=Math.atan2(p.x-next.x,p.z-next.z)-yaw;
    return yaw+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*3));
  }
  return {get active(){return active;},get automatic(){return automatic;},remaining,start,manual,stop,step,
    follow,freeLook(){lookFree=4;}};
}
