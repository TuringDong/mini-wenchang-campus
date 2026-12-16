// Reference values are regression baselines from the exterior meshes (metres).
// Each band is a repeated window sill, not a claim about accessible rooms.
const profiles=[
  {name:'日新楼',size:[97.454,53.332,26.37],pane:[.34,.43],sections:[
    ['西翼',0,18,[2.43,6.08,9.73,13.38,17.03]],
    ['中段',25,46,[2.76,6.09,9.73,13.39,17.03,20.68]],
    ['东翼',65,94,[2.43,6.08,9.73,13.38,17.03]]
  ]},
  {name:'艺术楼',size:[48.521,36.598,21.96],pane:[1.7,2.6],minimum:100,
    sections:[['主窗带',-25,24,[1,5.69,9.06,12.43,15.8,19.35]]]},
  {name:'食堂',size:[59.316,58.53,25.91],pane:[2.4,2.6],
    sections:[['低区',-31,0,[1.02,5.02,9.02]]]},
  {name:'操场北侧老楼',size:[24.7,13.31,16.8],pane:[1.7,1.8],
    sections:[['主体',-13,13,[.91,4.11,7.31,10.51,13.71]]]},
  {name:'主席台',size:[28,9.3,9.51],pane:[1.45,1.6],
    sections:[['底层',-14,14,[.86]]]}
];

function measureBands(g,profile,left,right){
  const p=g.attributes.position,idx=g.index?.array,levels=[];
  for(let i=0;i<(idx?.length??p.count);i+=3){
    const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2;
    const x=(p.getX(a)+p.getX(b)+p.getX(c))/3;
    if(x<left || x>right)continue;
    const low=Math.min(p.getY(a),p.getY(b),p.getY(c));
    const span=Math.max(p.getY(a),p.getY(b),p.getY(c))-low;
    if(span>=profile.pane[0] && span<=profile.pane[1])levels.push(low);
  }
  levels.sort((a,b)=>a-b);
  const groups=[];
  for(const y of levels){
    const previous=groups[groups.length-1];
    if(!previous || y-previous[0]>.4)groups.push([y]);
    else previous.push(y);
  }
  return groups.filter(group=>group.length>=(profile.minimum??20))
    .map(group=>group[Math.floor(group.length/2)]);
}

// Independent check on Rixin: count broad horizontal decks above ground.
// Merge the two faces of each slab and exclude small rooftop ornaments.
function rixinDecks(g,left,right){
  const p=g.attributes.position,ids=g.index?.array,areas=new Map();
  for(let i=0;i<(ids?.length??p.count);i+=3){
    const a=ids?ids[i]:i,b=ids?ids[i+1]:i+1,c=ids?ids[i+2]:i+2;
    const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,y=p.getY(a);
    if(x<left || x>right || y<2 || y!==p.getY(b) || y!==p.getY(c))continue;
    const area=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-
      (p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)))/2;
    const key=Math.round(y*10);
    areas.set(key,(areas.get(key)??0)+area);
  }
  const peaks=[...areas.keys()].filter(k=>areas.get(k)>180).sort((a,b)=>a-b);
  return peaks.filter((k,i)=>i===0||k-peaks[i-1]>10).length;
}

export function inspectBuildings(root){
  return profiles.map(profile=>{
    const {name}=profile,group=root.getObjectByName(name);
    const body=group?.children.find(o=>o.geometry?.attributes.color && !o.material.userData._isWindowGlass);
    const glass=group?.getObjectByName(name+'·窗玻璃');
    const issues=[],sections=[];
    if(!body || !glass)return {name,size:[],sections,issues:['缺少主体或窗玻璃']};
    const g=body.geometry;
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    const size=[max.x-min.x,max.z-min.z,max.y].map((v,i)=>v*group.scale[['x','z','y'][i]]);
    size.forEach((value,i)=>{
      if(!Number.isFinite(value)||Math.abs(value-profile.size[i])>.05)
        issues.push(['宽','深','高'][i]+'偏离基准 '+profile.size[i]+' m');
    });
    for(const [label,left,right,expected] of profile.sections){
      const bands=measureBands(glass.geometry,profile,left,right).map(y=>y*group.scale.y);
      if(bands.length!==expected.length)issues.push(label+'应有 '+expected.length+' 组窗带');
      else if(bands.some((y,i)=>Math.abs(y-expected[i])>.2))issues.push(label+'窗带标高变化');
      const decks=name==='日新楼'?rixinDecks(g,left,right):null;
      if(decks!==null && decks!==expected.length)issues.push(label+'楼板数量异常');
      sections.push({label,bands,decks});
    }
    return {name,size,sections,issues};
  });
}

export function describeLevels({name,sections}){
  if(!sections.length)return '无法核验';
  const count=sections[0].bands.length;
  if(name==='日新楼')return sections.map(s=>s.label+' '+s.bands.length+' 层').join(' · ');
  if(name==='食堂')return '低区 '+count+' 层，上部为高厅';
  if(name==='主席台')return '底层 '+count+' 组窗带，上方为看台';
  if(name==='艺术楼')return count+' 组窗带，含局部高区';
  return '暂按 '+count+' 层建模';
}
