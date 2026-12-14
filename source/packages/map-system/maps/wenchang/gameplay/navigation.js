import { route, tours } from './routes.js';

export function nearestStop({x,z}) {
  return route.reduce((best,stop)=>Math.hypot(x-stop.x,z-stop.z)<Math.hypot(x-best.x,z-best.z)?stop:best);
}

export function createTour({ player, tourButton, tourSelect, status, jumpTo, faceStop }) {
  const routeById=new Map(route.map(stop=>[stop.id,stop]));
  let guide=-1, currentTour;
  function stopTour(message=''){
    if(guide>=0)player.clearMoveGoal();
    guide=-1;
    tourButton.textContent='沿路线自动走';
    tourButton.setAttribute('aria-pressed','false');
    if(message)status.textContent=message;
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
      faceStop(destination);
      stopTour('导览结束，已到达'+destination.name);
      return;
    }
    player.setMoveGoal(...currentTour.points[guide]);
  }
  function remainingTour(){
    if(guide<0)return null;
    return [player.position,...currentTour.points.slice(guide).map(([x,z])=>({x,z}))];
  }
  return { stopTour, toggleTour, updateTour, remainingTour, isGuiding:()=>guide>=0 };
}
