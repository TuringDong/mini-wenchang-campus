export function buildCenterEntrance({ panel, point, fill, namePlate, length, yaw }) {
  panel(.035,.12,.265,.88,'#5b6b71');
  panel(.735,.12,.965,.88,'#5b6b71');
  panel(.29,.04,.71,.95,'#788487');
  panel(.33,.035,.67,.38,'#324449',.023);
  const sign=point(.5,.675,.079);
  namePlate('紫薇花',...sign,length*.26,1.42,'#ecd08a',false,yaw);
  const label=point(.5,.533,.078);
  namePlate('活动中心',...label,length*.20,.78,'#f2d9a1',false,yaw);
  for(const x of [.035,.735])for(let a=0;a<5;a++)for(let b=0;b<5;b++){
    const u=x+a*.046,v=.12+b*.152;
    fill([point(u,v,.03),point(u+.008,v,.03),point(u+.046,v+.152,.03),point(u+.038,v+.152,.03)],'#d0d4ca');
    fill([point(u+.046,v,.031),point(u+.038,v,.031),point(u,v+.152,.031),point(u+.008,v+.152,.031)],'#bdc6c1');
  }
}
