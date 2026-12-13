import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { high, tau } from '../core/plan.js';
import { animalBatch, makeBird, makeCat, makeSquirrel } from './animal-models.js';

const {clamp, damp, euclideanModulo, lerp, smoothstep} = THREE.MathUtils;
const {sin, cos, atan2, hypot} = Math;
const wrap = angle => atan2(sin(angle), cos(angle));

// Closed curves through the open space between the gatehouses, tree canopies
// and facades. Heights are absolute so the birds glide over the steps.
function flock(batch, points, speed, count) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), true);
  const length = path.getLength();
  const sample = (d, out) => path.getPointAt(euclideanModulo(d, length)/length, out);
  const previous = new THREE.Vector3(), next = new THREE.Vector3();
  const birds = Array.from({length:count}, (_, i) => {
    const bird = makeBird(batch);
    bird.body.scale.setScalar(1 - .063*i);
    return bird;
  });
  return time => {
    for (let i=0; i<count; i++) {
      const {body, wings} = birds[i];
      const phase = time*(1.4+.09*i) + i*2.4;
      const distance = speed*time - 2.7*i + .38*sin(phase);
      const p = sample(distance, body.position);
      sample(distance-1.4, previous);
      sample(distance+1.4, next);
      const dx=next.x-previous.x, dz=next.z-previous.z;
      const turn=wrap(atan2(next.x-p.x,next.z-p.z) - atan2(p.x-previous.x,p.z-previous.z));
      const bank=clamp(-turn*1.7,-.72,.72);
      body.rotation.set(-atan2(next.y-previous.y,hypot(dx,dz)), atan2(dx,dz), bank, 'YXZ');
      const spread = (i%2 ? 1 : -1)*i*.47 + .22*sin(phase*.62);
      p.x += spread*dz*.35;
      p.z -= spread*dx*.35;
      const beat = time*(19+i*1.2) + i*1.8;
      const flap = smoothstep(cos(phase),-.52,.28);
      p.y += .43*i + .22*sin(phase) - .045*flap*sin(beat);
      for (const {side, arm, tip} of wings) {
        arm.rotation.z = side*(.17 + .76*flap*sin(beat));
        tip.rotation.z = side*(-.09 + .42*flap*sin(beat-1.1));
      }
    }
  };
}

function squirrel(batch, [start,end], index) {
  const {x,z}=start, {x:u,z:v}=end;
  const {base, hips, chest, head, tail, feet} = makeSquirrel(batch, index%2 ? '#ba5524' : '#a04420');
  const length = hypot(u-x,v-z), yaw = atan2(u-x,v-z);
  const hops = Math.round(length/.86);
  let distance=0, direction=1, pause=3.6+index*.73, running=0;
  base.position.copy(start);
  base.rotation.y=yaw+Math.PI;
  return (time,dt,player) => {
    const p=base.position;
    const phase=time+index*1.71;
    const near=player && hypot(player.x-p.x,player.z-p.z)<2.6;
    if (near) {
      // Hide toward the trunk when a visitor approaches the bed.
      direction=-1;
      pause=0;
    }
    if(!near && distance===0)direction=1;
    pause=Math.max(0,pause-dt);
    const before=distance;
    if (!pause) {
      distance=clamp(distance + direction*dt*(near ? 4.8 : 3.05),0,length);
      if (distance===0 || distance===length) {
        direction=distance===0 ? 1 : -1;
        pause=3.7+1.5*sin(phase);
      }
    }
    const t=distance/length;
    base.position.lerpVectors(start,end,t);
    const moving=distance!==before;
    running=damp(running, moving ? 1 : 0, 14,dt);
    const facing=yaw + (distance<before ? Math.PI : 0);
    const target=moving ? facing : yaw + (t<.5 ? Math.PI : 0) + .4*sin(phase);
    base.rotation.y += wrap(target-base.rotation.y)*(1-Math.exp(-dt*13));

    // Tie each bound to the distance travelled, landing on both path ends.
    const stride = (t*hops)%1;
    const leap = 4*stride*(1-stride);
    hips.position.y=.14*leap;
    chest.position.y=.115+.024*running;
    chest.rotation.x=.72*running + .045*sin(phase*4);
    head.rotation.x=-.57*running + .12*sin(phase*9);
    head.rotation.y=(1-running)*.59*sin(phase*2.4);
    tail.rotation.x=-.46*running+.12*sin(phase*4)+.18*leap;
    tail.rotation.y=.3*sin(phase*3);
    for (const foot of feet) foot.rotation.x=.72*running*sin(tau*stride);
  };
}

function cat(batch, seated) {
  const {base, body, eyes, head, legs, tail} = makeCat(batch,seated);
  // Both beds have a raised lawn, 27 cm above the plaza.
  const x=12.06,z=-1.87,u=12.06,v=3.87;
  const turf=high+.27;
  const length=hypot(u-x,v-z), yaw=atan2(u-x,v-z);
  let walk=2.9;
  if (seated) {
    base.position.set(-12.09,turf,26.32);
    base.rotation.y=1.12;
  } else {
    base.position.set(x,turf,z);
    base.rotation.y=yaw;
  }
  return (time,dt,player) => {
    const p=base.position;
    const distance=player ? hypot(player.x-p.x,player.z-p.z) : Infinity;
    const attention=1-smoothstep(distance,1.4,4.5);
    const phase=time+(seated ? 0 : 1.9);
    if (!seated) {
      // Pause at each end and slow to a stop when approached.
      const pace=smoothstep(distance,1.05,2.3);
      walk+=dt*pace;
      const reverse=walk%20>=10;
      const progress=clamp((walk%10)/7,0,1);
      const t=reverse ? 1-progress : progress;
      base.position.set(lerp(x,u,t),turf,lerp(z,v,t));
      const facing=yaw+((walk+1.3)%20>=10 ? Math.PI : 0);
      base.rotation.y+=wrap(facing-base.rotation.y)*(1-Math.exp(-dt*7));
      const stride=tau*progress*length/.76;
      const step=pace*smoothstep(progress,0,.04)*(1-smoothstep(progress,.96,1));
      for (const {leg,paw,side,front} of legs) {
        const angle=stride + (side<0 ? Math.PI : 0) + (front<0 ? 1.95 : 0);
        leg.rotation.x=.58*sin(angle)*step;
        paw.rotation.x=-leg.rotation.x;
        const contact=paw.scale.y-paw.position.y*cos(leg.rotation.x)+paw.position.z*sin(leg.rotation.x);
        leg.position.y=contact+.048*Math.max(0,-cos(angle))*step;
      }
      body.position.y=.015*step*cos(2*stride);
    }
    const gaze=player ? wrap(atan2(player.x-p.x,player.z-p.z)-base.rotation.y) : 0;
    const look=lerp(.54*sin(phase*1.6),clamp(gaze,-1.2,1.2),attention);
    head.rotation.y=damp(head.rotation.y,look,5,dt);
    head.rotation.x=damp(head.rotation.x,.1*sin(phase*2.2)-.39*attention,6,dt);
    head.rotation.z=.087*sin(phase*1.8);
    eyes.scale.y=.06+.94*smoothstep(Math.abs(phase%4.2-2.8),.03,.16);
    body.scale.y=1+.018*sin(phase*3.1);
    tail.rotation.y=(seated ? .19 : .54)*sin(phase*2.75);
    tail.rotation.z=seated ? 0 : .28*sin(phase*2.1);
  };
}

export function buildWildlife(root,perches) {
  const batch=animalBatch(root);
  const animals=[
    flock(batch, [[-.6,3.3,77],[5,4.2,74],[9,7,60],[2,5.9,51],[-9,3.7,56],[-6,4.5,72]], 6.4,2),
    ...perches.map((run,i)=>squirrel(batch,run,i)),
    cat(batch,true),
    cat(batch,false),
  ];
  const draw=batch.finish();
  let time=0;
  // The shared campus loader supplies elapsed time as argument two. Integrate
  // only outdoor frames here so coming back from a room resumes the same poses.
  function update(dt, _elapsed, player) {
    time+=dt;
    for (const animate of animals) animate(time,dt,player);
    draw();
  }
  update(0);
  return update;
}
