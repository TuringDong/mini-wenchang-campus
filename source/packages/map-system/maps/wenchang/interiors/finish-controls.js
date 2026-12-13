const labels={
  mirror:'活动室镜面',upholstery:'座椅布面',walnut:'深色木器',oak:'浅木墙板',curtain:'窗帘',
  porcelain:'教室地砖',plaster:'墙面涂料',ceiling:'吊顶面板',enamel:'烤漆金属',
  basalt:'碑石',glass:'展柜玻璃',steel:'拉丝金属',brass:'黄铜',lacquer:'漆木',
  limestone:'石台与柱础',paving:'石材地砖',vermilion:'朱红墙面',paint:'梁枋彩绘',paper:'纸张',slate:'哑光涂层'
};

// Collect each material only once. Printed panels use individual texture maps
// but follow their shared finish. Preserve each mesh's original tint.
export function editableFinishes(scene){
  const groups=new Map(),seen=new Set();
  scene.traverse(({material:m})=>{
    if(!m?.isMeshStandardMaterial||seen.has(m))return;
    seen.add(m);
    if(!groups.has(m.name)){
      groups.set(m.name,{
        label:labels[m.name],items:[],
        defaults:{brightness:100,roughness:Math.round(m.roughness*100),metalness:Math.round(m.metalness*100),
          ...(m.bumpMap?{relief:100}:{}),...(m.transparent?{opacity:Math.round(m.opacity*100)}:{})}
      });
    }
    groups.get(m.name).items.push({m,color:m.color.clone(),bump:m.bumpScale});
  });
  return groups;
}

export function applyFinish(group,values){
  for(const {m,color,bump} of group.items){
    m.color.copy(color).multiplyScalar(values.brightness/100);
    m.roughness=values.roughness/100;
    m.metalness=values.metalness/100;
    if(m.bumpMap)m.bumpScale=bump*values.relief/100;
    if(m.transparent)m.opacity=values.opacity/100;
  }
}

export function finishControls(toggle,panel){
  const picker=panel.querySelector('select'), reset=panel.querySelector('button');
  const sliders=[...panel.querySelectorAll('input')];
  // Keep numbers only when switching rooms. Never retain disposed WebGL objects.
  const edits=new Map();
  let groups,room;
  const key=name=>room+'/'+name;

  function show(open){
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    if(open)panel.scrollIntoView({block:'nearest'});
  }
  function sync(){
    const name=picker.value, group=groups.get(name);
    const values=edits.get(key(name))??group.defaults;
    const glass=name==='glass';
    for(const input of sliders){
      const label=input.parentElement;
      label.hidden=!(input.name in values);
      if(label.hidden)continue;
      if(input.name==='roughness')input.min=glass?55:5;
      if(input.name==='metalness')input.max=glass?35:100;
      input.value=values[input.name];
      label.querySelector('span').textContent=input.value+'%';
      input.setAttribute('aria-valuetext',input.value+'%');
    }
    reset.disabled=!edits.has(key(name));
  }
  toggle.onclick=()=>show(panel.hidden);
  picker.onchange=sync;
  for(const input of sliders){
    input.oninput=()=>{
      const name=picker.value,group=groups.get(name);
      const values={...group.defaults,...edits.get(key(name)),[input.name]:input.valueAsNumber};
      if(Object.keys(values).every(prop=>values[prop]===group.defaults[prop]))edits.delete(key(name));
      else edits.set(key(name),values);
      applyFinish(group,values);
      sync();
    };
  }
  reset.onclick=()=>{
    const name=picker.value,group=groups.get(name);
    edits.delete(key(name));
    applyFinish(group,group.defaults);
    sync();
  };

  return {
    bind(id,scene){
      room=id;
      groups=editableFinishes(scene);
      const names=Object.keys(labels).filter(name=>groups.has(name));
      picker.replaceChildren(...names.map(name=>new Option(labels[name],name)));
      for(const [name,group] of groups){
        const values=edits.get(key(name));
        if(values)applyFinish(group,values);
      }
      sync();
    },
    unbind(){
      show(false);
      groups=null;
      picker.replaceChildren();
    }
  };
}
