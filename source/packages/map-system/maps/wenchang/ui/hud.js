import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { blocks } from '../core/layout.js';
import { toLocal, mapBuildings } from '../core/plan.js';

export function createLabels(viewport, jumpTo) {
  const libraryLabel=document.querySelector('#library-label');
  const libraryFootprint=mapBuildings[blocks.findIndex(block=>block.id==='library')];
  const libraryAnchor=new THREE.Vector3();
  for(const [x,z] of libraryFootprint){
    libraryAnchor.x+=x/libraryFootprint.length;
    libraryAnchor.z+=z/libraryFootprint.length;
  }
  libraryAnchor.y=23;
  const labelPoint=new THREE.Vector3();
  const labels=[];
  function label(text,u,v,height){
    const el=document.createElement('span');
    el.className='site-label'; el.textContent=text; el.hidden=true;
    viewport.append(el);
    const [x,z]=toLocal([u,v]);
    labels.push({el,anchor:new THREE.Vector3(x,height,z)});
  }
  for(const id of ['arc','track-wing','far-wing','east-wing','old-dorm','toilet','west-wing','residence','shops']){
    const b=blocks.find(b=>b.id===id);
    const [u,v]=b.ring.reduce(([a,c],[x,y])=>[a+x/b.ring.length,c+y/b.ring.length],[0,0]);
    label(b.name,u,v,b.height+3);
  }
  label('东门',147,-25,7);
  label('南门',-116,134,6);
  label('空中连廊',43,51,21);
  label('爨文化博物馆',-65,85,8);
  label('明月亭',-128,-17,9);
  label('下沉广场',-2,26,3);
  label('小公园',51,94,7);
  label('车库入口',79,-51,5);
  label('车库出口',18,-40,5);
  libraryLabel.addEventListener('click',()=>jumpTo('library'));
  return {
    show(enabled) {
      libraryLabel.hidden=!enabled;
      if(!enabled)for(const {el} of labels)el.hidden=true;
    },
    project(camera) {
      labelPoint.copy(libraryAnchor).project(camera);
      libraryLabel.hidden=labelPoint.z>1 || Math.abs(labelPoint.x)>.91 || Math.abs(labelPoint.y)>.86;
      libraryLabel.style.left=(50+50*labelPoint.x)+'%';
      libraryLabel.style.top=(50-50*labelPoint.y)+'%';
      const placed=libraryLabel.hidden?[]:[[labelPoint.x,labelPoint.y]];
      for(const {el,anchor} of labels){
        const {x,y,z}=labelPoint.copy(anchor).project(camera);
        el.hidden=z>1 || Math.abs(x)>.93 || Math.abs(y)>.91 ||
          placed.some(([a,b])=>Math.abs(a-x)*viewport.clientWidth<111 && Math.abs(b-y)*viewport.clientHeight<42);
        if(el.hidden)continue;
        placed.push([x,y]);
        el.style.left=(50+50*x)+'%';
        el.style.top=(50-50*y)+'%';
      }
    }
  };
}
