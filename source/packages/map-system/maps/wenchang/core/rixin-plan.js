// Model coordinates start at the southwest corner. The south facade is skewed
// relative to the field. Keep these dimensions in sync with rixin/verify.py.
const low=2.05, high=6.35, west=26.32, east=44.68;
const inner=x=>16+Math.min(1,Math.max(0,(x-35)/25));
function site([x,y]){
  const front=4*x/94;
  if(y>14)return [x-150-(x<16.5?(y-14)/30:0),68-inner(x)-(y-14)];
  return [x-150,68-front-(inner(x)-front)*y/14];
}

export function rixinOffset(x,depth){
  if(x<0||x>94||depth< -3||depth>46)return 0;
  const front=4*x/94;
  const y=depth>inner(x)?14+depth-inner(x):14*(depth-front)/(inner(x)-front);
  if(x>=18.9&&x<=52.1&&y>=low&&y<=high){
    const run=Math.max(west-x,x-east);
    if(run>=0)return .103+.135*Math.min(4,1+Math.floor(run/.36));
  }
  if(x>=21.82&&x<=49.2&&y>=-2&&y<=16.9)return .103;
  if(x>=15&&x<=27.28&&y>=14&&y<=15.6)return .09;
  return (y>=0&&y<=14)||(y>14&&x+(y-14)/30<=15&&y<=44) ? .09 : 0;
}

export function rixinFootprints(toLocal){
  const rings=[];
  function add(...points){rings.push(points.map(p=>toLocal(site(p))));}
  function box(a,b,c,d){add([a,c],[b,c],[b,d],[a,d]);}
  // Short runs keep the player grid from stretching diagonal rails into the gallery.
  function rail(a,b,c,d){
    const count=Math.ceil((b-a)/.4);
    for(let i=0;i<count;i++)box(a+(b-a)*i/count,a+(b-a)*(i+1)/count,c,d);
  }
  // Recess the lobby doors into each wing. Keep the through passage open.
  box(0,18.9,0,11);
  box(0,12.25,11,44);
  box(52.1,94,0,11);
  for(const [a,b] of [[18.9,22],[49,52.1]]){
    box(a,b,0,low);
    box(a,b,high,11);
  }
  for(const [a,b] of [[22,west],[east,49]]){
    rail(a,b,low,low+.14);
    rail(a,b,high-.14,high);
  }
  box(27.28,31.32,14,17.6);
  rail(26,27.28,15.6,15.95);
  box(26,27.28,15.95,17.6);
  box(60,69,14,17.6);
  for(const x of [22.60,40.22])rail(x,x+3.18,15.84,16.04);
  for(const [a,b] of [[15.1,22],[49,59.9],[69.1,94]])rail(a,b,13.75,14.215);
  const posts=[[22.44,10.4],[48.57,10.4],[31.3,13.58],[39.3,13.58],[31.3,.37],[39.3,.37]];
  for(const x of [27.06,43.52])for(const y of [.37,7.8,13.58])posts.push([x,y]);
  for(const [x,y] of posts){
    add(...Array.from({length:12},(_,i)=>[x+.58*Math.cos(i*Math.PI/6),y+.58*Math.sin(i*Math.PI/6)]));
  }
  for(const x of [15.2,20.5,59.8,69.2,75.25,81.5,87.75,93.75])box(x-.215,x+.215,13.43,13.91);
  for(const y of [16.5,22,27.5,33,38.5,43.7])box(14.43,14.89,y-.21,y+.21);
  return rings;
}
