import { gardenTools } from '../core/garden-tools.js';
import { tau } from '../core/plan.js';

export function buildMingyue(tools){
  const {box,post,face,rail,sign}=gardenTools(tools,-128,-17);
  const red='#922f28',blue='#214b72',jade='#43877a',gold='#ddae54',stone='#aea89a';
  const corner=(i,r,y)=>[r*Math.sin((i-.5)*tau/6),y,r*Math.cos((i-.5)*tau/6)];
  const polygon=(r,y)=>Array.from({length:6},(_,i)=>corner(i,r,y));
  const base=polygon(2.31,.49);
  face(base,stone);
  for(let i=0;i<6;i++){
    const a=base[i],b=base[(i+1)%6];
    face([a,b,corner(i+1,2.31,0),corner(i,2.31,0)],'#81786b');
    const [x,,z]=corner(i,2,0);
    post(x,z,.19,.49,.67,stone,true);
    post(x,z,.123,.67,3.75,red);
    post(x,z,.16,3.08,3.24,gold);
    const [u,,v]=corner(i,1.29,0);
    post(u,v,.1,3.71,5.61,red);
    for(const [r,h,col,w] of [[2,2.94,blue,.18],[2,3.14,jade,.18],[2,3.36,red,.24],
      [1.29,4.47,red,.13],[1.29,5.03,blue,.18],[1.29,5.21,red,.17],[1.29,5.34,gold,.07]]){
      rail(corner(i,r,h),corner(i+1,r,h),w,col);
    }
    if(i!==0&&i!==3){
      rail(corner(i,1.89,.94),corner(i+1,1.89,.94),.26,stone);
      rail(corner(i,2.09,1.36),corner(i+1,2.09,1.36),.095,red);
      for(let j=1;j<9;j++){
        const edge=(r,y)=>corner(i,r,y).map((n,k)=>n+(corner(i+1,r,y)[k]-n)*j/9);
        rail(edge(1.94,1),edge(2.09,1.36),.065,jade);
      }
    }
  }
  for(const side of [-1,1])for(let i=0;i<3;i++){
    box(0,side*(2.16+i*.32),1.55,.32,0,.38-i*.115,stone);
  }
  post(0,0,.18,.49,1.12,stone,true);
  post(0,0,.51,1.12,1.21,'#d7cdbc',true);
  for(const x of [-.77,.77])post(x,0,.18,.49,.89,stone,true);
  function tier(radius,neck,h,rise,tip){
    for(let i=0;i<6;i++){
      function p(j,k){
        const t=k/10,f=j/40,r=radius+(neck-radius)*t;
        const y=h+rise*t**1.8+tip*(2*f-1)**4*(1-t)**2+(j%2)*.045;
        const a=corner(i,r,y),b=corner(i+1,r,y);
        return a.map((n,l)=>n+(b[l]-n)*f);
      }
      for(let j=0;j<40;j++){
        for(let k=0;k<10;k++){
          face([p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1)],
            ['#b55232','#de7848','#99412d','#ce653c'][(j+2*Math.floor(k/3))%4]);
          if(j===0)rail(p(0,k),p(0,k+1),.11,red);
        }
        rail(p(j,0),p(j+1,0),.098,'#ad4930');
        if(j%4===2){
          const under=k=>p(j,k).map((n,l)=>l===1?n-.125:n);
          rail(under(0),under(6),.088,j%8===2?red:blue);
          rail(under(0),under(.43),.095,gold);
        }
      }
    }
  }
  tier(3.06,1.14,3.63,.75,.85);
  tier(2.39,.07,5.47,1.38,.94);
  post(0,0,.14,6.77,7.14,gold);
  post(0,0,.06,7.14,7.39,red);
  box(0,1.83,1.25,.11,2.77,3.36,gold);
  box(0,1.9,1.19,.05,2.8,3.33,'#252426');
  sign('明月亭',0,3.06,1.94,1.78,.61);
  for(const s of [-1,1]){
    box(s,1.864,.224,.053,1.25,2.74,'#272c29');
    sign(s<0?'清风明月自来往':'高山流水同古今',s,2,1.91,.37,1.43,true);
  }
}
