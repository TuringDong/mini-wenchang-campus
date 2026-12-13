import { gardenTools } from '../core/garden-tools.js';
import { tau, plazaDepth } from '../core/plan.js';

export function buildPlaza(tools){
  const {face,post,box}=gardenTools(tools,-2,26);
  const stone='#d5c8bc',edge='#a48f84',base=-plazaDepth+.055;
  function ring(r,R,y,drop,color,cz=0,n=128){
    const p=(i,d,h)=>[Math.sin(i*tau/n)*d,h,cz+Math.cos(i*tau/n)*d];
    for(let i=0;i<n;i++){
      const a=p(i,r,y),b=p(i+1,r,y),c=p(i+1,R,y),d=p(i,R,y);
      face(r?[a,b,c,d]:[a,c,d],color);
      if(drop>0)face([a,b,p(i+1,r,y-drop),p(i,r,y-drop)],edge);
      if(drop<0)face([d,c,p(i+1,R,y+drop),p(i,R,y+drop)],edge);
    }
  }
  ring(0,11.6,base,0,'#d7d1c7');
  for(let i=0;i<6;i++)ring(11.6+i*.4,12+i*.4,base+(i+1)*.16,.16,i%2?stone:'#e2d8cc');
  // Inlaid radial bands and paving joints stop at the stair edge.
  for(let i=-18;i<=18;i++){
    const d=i*.62,l=Math.sqrt(11.59**2-d*d);
    face([[d-.012,base+.005,-l],[d+.012,base+.005,-l],[d+.012,base+.005,l],[d-.012,base+.005,l]],'#b8afa3');
    face([[-l,base+.006,d-.012],[l,base+.006,d-.012],[l,base+.006,d+.012],[-l,base+.006,d+.012]],'#b8afa3');
  }
  ring(8.26,8.4,base+.013,0,edge);
  for(let i=0;i<8;i++){
    const a=i*tau/8,s=Math.sin(a),c=Math.cos(a);
    face([[0,-.06],[11.6,-.06],[11.6,.06],[0,.06]].map(([r,w])=>[r*s+w*c,base+.016,r*c-w*s]),edge);
  }
  for(let i=0;i<3;i++)ring(i===2?0:4.44-i*.36,4.8-i*.36,base+.12*(i+1),-.12,'#e6ddd0',-6);
  ring(2.08,2.21,base+.375,0,edge,-6);
  for(let i=0;i<8;i++){
    const p=(r,k)=>[r*Math.sin(k*tau/8),base+.38,-6+r*Math.cos(k*tau/8)];
    face([p(0,0),p(1,i-.5),p(2,i),p(1,i+.5)],i%2?edge:'#85776b');
  }
  for(const x of [-2.03,0,2.03]){
    const z=-8.46;
    for(const [r,a,b] of [[.32,0,.12],[.25,.12,.23],[.196,.23,2.91],[.25,2.91,3.04],[.32,3.04,3.15]]){
      post(x,z,r,base+.36+a,base+.36+b,'#f3e7d2',true);
    }
    for(let i=0;i<12;i++)post(x+.19*Math.sin(i*tau/12),z+.19*Math.cos(i*tau/12),.022,
      base+.62,base+3.22,stone,false,6);
  }
  box(0,-11.45,9.16,1.54,2.6,2.8,'#675640');
  for(let i=-7;i<=7;i++)box(i*.58,-11.45,.12,2.2,2.8,2.94,'#917250');
  for(const s of [-1,1]){
    box(4.8*s,-5,1.2,2,base,base+.62,stone,true);
    for(let j=0;j<4;j++)post(s*(5+j*2.6),-11.45,.14,-.72,2.82,'#77624e',true);
    box(8.8*s,-11.45,8.4,1.54,2.6,2.8,'#675640');
    for(let i=0;i<15;i++)box(s*(4.7+i*.58),-11.45,.12,2.2,2.8,2.94,'#917250');
  }
}
