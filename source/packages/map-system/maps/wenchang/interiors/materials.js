import * as THREE from '../../../../../vendor/three/build/three.module.js';

// Dimensions are in metres. Pigment comes from the instance, the finish from
// the substrate. Wood on a lectern and wood on the wall share grain, not gloss.
const finishes = {
  plaster:    {roughness:.94, pattern:'plaster', bump:.0014},
  ceiling:    {roughness:.96, pattern:'plaster', bump:.001},
  oak:        {roughness:.61, pattern:'wood',    bump:.0025},
  walnut:     {roughness:.31, pattern:'wood',    bump:.001, bevel:.007},
  upholstery: {roughness:.95, pattern:'weave',   bump:.0018, bevel:.042},
  curtain:    {roughness:.87, pattern:'weave',   bump:.0012, bevel:.024},
  porcelain:  {roughness:.32, pattern:'mineral', bump:.0009},
  paving:     {roughness:.37, pattern:'mineral', bump:.0028, bevel:.004},
  limestone:  {roughness:.69, pattern:'mineral', bump:.0045, bevel:.009},
  basalt:     {roughness:.91, pattern:'basalt',  bump:.009},
  lacquer:    {roughness:.28, pattern:'lacquer', bump:.0007, bevel:.004},
  vermilion:  {roughness:.79, pattern:'plaster', bump:.002},
  enamel:     {roughness:.46, metalness:.25, bevel:.003},
  mirror:     {roughness:.075,metalness:.96,bevel:.003},
  steel:      {roughness:.38, metalness:.78, pattern:'brushed', bump:.0004, bevel:.003},
  brass:      {roughness:.32, metalness:.81, pattern:'brushed', bump:.0004, bevel:.003},
  slate:      {roughness:.84, pattern:'plaster', bump:.0026},
  paper:      {roughness:.96},
  paint:      {roughness:.57},
  glass:      {roughness:.55, transparent:true, opacity:.13, depthWrite:false}
};

// Clear head-on, more reflective towards grazing angles. Use the filtered
// environment of the room for the pane so lettering stays visible through it.
function displayGlass(material){
  material.userData._isWindowGlass=true;
  material.customProgramCacheKey=()=>'wenchang-display-glass';
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 viewDir = normalize(vViewPosition);
      float rim = pow(1.0 - saturate(dot(viewDir,normal)), 3.0);
      diffuseColor.a = min(.82, opacity * (.72 + 6.0 * rim));
      outgoingLight = totalDiffuse * .42 + totalSpecular;
      #ifdef USE_ENVMAP
        outgoingLight += getIBLRadiance(viewDir,normal,roughnessFactor) * 1.25;
      #endif
      #include <opaque_fragment>
    `);
  };
}

const metres = {wood:1.28, weave:.36, mineral:1.68, basalt:.72, lacquer:.8, plaster:.82, brushed:.36};
const tau=2*Math.PI;

// Soft spill from the two recessed strips along the edges of each panel.
// The local V coordinate runs from -depth/2 to +depth/2 in metres.
export function ceilingSpill(material,depth){
  const fade=new Uint8Array(128*4);
  for(let i=0;i<128;i++){
    const value=Math.round(255*Math.exp(-Math.min(i,127-i)/9));
    fade.set([value,value,value,255],i*4);
  }
  const map=new THREE.DataTexture(fade,1,128);
  map.offset.y=.5;
  map.repeat.y=1/depth;
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  material.emissive.set('#ffd994');
  material.emissiveIntensity=.38;
  material.emissiveMap=map;
}

// Tileable value noise. Seed and wavelength stay fixed across room changes.
function noise(nx,ny,random){
  const values=Float32Array.from({length:nx*ny},()=>random()*2-1);
  const smooth=t=>t*t*(3-2*t);
  return (u,v)=>{
    const x=(u+1)*nx, y=(v+1)*ny;
    const i=Math.floor(x), j=Math.floor(y);
    const a=i%nx, b=(i+1)%nx, c=(j%ny)*nx, d=((j+1)%ny)*nx;
    const s=smooth(x-i), t=smooth(y-j);
    return (values[c+a]*(1-s)+values[c+b]*s)*(1-t)+(values[d+a]*(1-s)+values[d+b]*s)*t;
  };
}

function makePattern(kind){
  let seed=1425;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const large=noise(5,5,random), fine=noise(23,23,random), grit=noise(85,85,random);
  const fibres=noise(4,125,random);
  const size=kind==='basalt'||kind==='wood'||kind==='mineral'?512:256;
  const albedo=new Uint8ClampedArray(size*size*4), relief=new Uint8ClampedArray(albedo.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size, v=y/size, i=(y*size+x)*4;
    const n=large(u,v), f=fine(u,v), g=grit(u,v), dust=random()-.5;
    let value, height;
    switch(kind){
      case 'wood': {
        const curve=v+.009*n+.0009*f;
        const ring=Math.sin(tau*36*curve+3*n+.15*g);
        height=.52+.28*fibres(u,curve)+.10*ring+.13*dust;
        value=.84+.058*n+.34*(height-.5)-.085*Math.pow(Math.max(0,ring),8);
        break;
      }
      case 'weave': {
        const a=Math.sin(tau*48*u), b=Math.sin(tau*48*v);
        height=.52+.24*(a+b)+.12*Math.cos(tau*24*(u+v));
        value=.84+.32*(height-.5)+.13*dust+.05*f;
        break;
      }
      case 'mineral': {
        const vein=Math.max(0,1-Math.abs(n+.21*f+.09*g)*12);
        value=.84+.105*n+.065*f+.05*g+.07*dust-.083*vein;
        height=.54+.23*g+.24*dust-.16*vein;
        break;
      }
      case 'basalt': {
        const pore=g+f*.26<-.86?.11:0;
        height=.56+.2*f+.23*g+.22*dust-pore;
        value=.78+.082*n+.072*f+.076*g+.18*dust-pore;
        break;
      }
      case 'brushed':
        height=.5+.42*fibres(u,v)+.14*dust;
        value=.91+.22*(height-.5);
        break;
      case 'lacquer':
        height=.5+.09*f+.16*dust;
        value=.92+.043*n+.04*fibres(v,u)+.017*dust;
        break;
      default:
        height=.5+.23*g+.46*dust;
        value=.94+.029*n+.024*f+.052*dust;
    }
    albedo[i]=albedo[i+1]=albedo[i+2]=255*value;
    relief[i]=255*height; // Three reads height from R and roughness from G.
    relief[i+1]=255*(.91+.13*(.5-height)+.049*n);
    albedo[i+3]=relief[i+3]=255;
  }
  function tile(bytes){
    const map=new THREE.DataTexture(new Uint8Array(bytes.buffer),size,size);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;
    map.generateMipmaps=true;
    map.anisotropy=4;
    map.repeat.setScalar(1/metres[kind]);
    map.needsUpdate=true;
    return map;
  }
  const detail=tile(relief);
  return {map:tile(albedo),bumpMap:detail,roughnessMap:detail};
}

// Owned by one room. Only allocate the finishes it actually uses.
export function materialLibrary(){
  const patterns=new Map(), materials=new Map();
  function surface(name){
    if(materials.has(name))return materials.get(name);
    const {pattern,bump,bevel,...properties}=finishes[name];
    if(pattern&&!patterns.has(pattern))patterns.set(pattern,makePattern(pattern));
    const material=new THREE.MeshStandardMaterial({name,...properties,...patterns.get(pattern)});
    if(bump)material.bumpScale=bump;
    if(name==='glass')displayGlass(material);
    materials.set(name,material);
    return material;
  }
  return {surface,bevel:name=>finishes[name].bevel||0};
}
