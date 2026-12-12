export function buildGate({ box, namePlate }) {
  const concrete={wall:'#9a9286',roof:'#c6bcac',trim:'#dfd8c8',style:'solid'};
  const granite={wall:'#7b665b',roof:'#bda497',trim:'#c9b7a8',style:'solid'};
  // School gate pavilions and the vertical stone sign face the approach.
  const gateRoof={wall:'#66574b',roof:'#817265',style:'solid'};
  box(-14,73,10.7,6.1,0,3.75,concrete,true);
  box(-14,73,11.8,7.0,3.75,4.26,gateRoof);
  box(-13.4,76.08,6,.055,.64,3.0,{wall:'#52696c',roof:'#7d9896',style:'solid'});
  for(const x of [-15.55,-13.4,-11.25])box(x,76.14,.11,.07,.64,3.0,concrete);
  box(14.9,73.0,10.1,6.0,0,3.62,concrete,true);
  box(14.9,73.0,11.1,6.9,3.62,4.16,gateRoof);
  box(9.2,74.4,2.35,2.30,0,9.0,granite,true);
  box(9.2,75.57,1.55,.08,.79,8.82,{wall:'#745249',roof:'#8e6a5a',style:'solid'});
  namePlate('曲靖市第一中学',9.2,4.59,75.64,1.44,7.25,'#ecca71',true);
  namePlate('校园警务室',-13.7,3.29,76.11,5.4,.62,'#eef4e9');
  for(const x of [-8.8,7.1]) {
    for(let i=0;i<7;i++)box(x+i*.19,72.9,.08,.29,0,1.15,{wall:'#4a5654',roof:'#7c8481',style:'solid'});
  }
}
