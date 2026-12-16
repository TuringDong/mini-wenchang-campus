import {inspectBuildings,describeLevels} from '../buildings/measure.js';

export function bindBuildingCheck(panel,root){
  panel.addEventListener('toggle',()=>{
    const list=panel.querySelector('ul');
    if(!panel.open || list.childElementCount)return;
    const rows=inspectBuildings(root);
    const passed=rows.filter(row=>!row.issues.length).length;
    panel.querySelector('output').textContent=passed+' / '+rows.length+' 符合模型基准';
    for(const row of rows){
      const item=document.createElement('li');
      const title=document.createElement('strong');
      const size=document.createElement('span');
      const levels=document.createElement('span');
      title.textContent=row.name;
      size.textContent=row.size.length?row.size.map(n=>n.toFixed(2)).join(' × ')+' m':'尺寸缺失';
      levels.textContent=describeLevels(row);
      item.append(title,size,levels);
      if(row.issues.length){
        const warning=document.createElement('b');
        warning.textContent='需复核 · '+row.issues.join('、');
        item.append(warning);
      }
      list.append(item);
    }
  });
}
