// 24-unit line icons shared by map markers and accessible controls.
const paths={
  all:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  study:'M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6M22 9v7',
  life:'M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10',
  sport:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3v18M6 5q7 7 0 14M18 5q-7 7 0 14',
  gate:'M3 21V4h18v17M2 8h20M7 21v-8a5 5 0 0 1 10 0v8',
  culture:'M12 2v3M3 9q6 0 9-5 3 5 9 5l-2 2H5zM7 11v8m10-8v8M4 19h16M2 22h20',
  other:'M4 21V4h11v17m0-12h5v12M2 21h20M8 8h3m-3 4h3m-3 4h3',
  room:'M3 21h18M6 21V3h12v18M9 21V6l7-2v17m-3-8h.5',
  pin:'M12 22S4 15 4 9a8 8 0 1 1 16 0c0 6-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  close:'M6 6l12 12M18 6 6 18',back:'M20 12H4m7-7-7 7 7 7',
  next:'M9 6l6 6-6 6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  home:'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5',
  locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  route:'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 6h10a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h10',
  nav:'M3 11l18-8-8 18-2-8z',ok:'M4 12l5 5 11-11',
  cube:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
  rotate:'M3 5v6h6M3 11a9 9 0 1 1 2 7',flag:'M5 22V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'
};
export const icon=(id,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[id]}"/></svg>`;
const cache=new Map();
export function glyph(ctx,id,x,y,size){
  if(!cache.has(id))cache.set(id,new Path2D(paths[id]));
  ctx.save();ctx.translate(x-size/2,y-size/2);ctx.scale(size/24,size/24);
  ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='white';
  ctx.stroke(cache.get(id));ctx.restore();
}
