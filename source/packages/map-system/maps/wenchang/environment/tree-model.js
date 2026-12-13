import * as THREE from '../../../../../vendor/three/build/three.module.js';
import { createCampusPixelCanopyGeometry } from '../../../../world-kits/src/campus-materials.js';
import { terrainElevation, tau } from '../core/plan.js';
import { randomSource, leafAtlas, barkMap, shadeMap } from './tree-textures.js';

const { Vector3, Color } = THREE;
const up = new Vector3(0, 1, 0);
const radial = (angle, radius, y) => new Vector3(Math.cos(angle)*radius, y, Math.sin(angle)*radius);

// Use the shared canopy's vertices as growth directions, leaving its faces open.
function canopyDirections() {
  const position = createCampusPixelCanopyGeometry().attributes.position;
  const directions = [];
  for (let i = 0; i < position.count; i++) {
    const v = new Vector3().fromBufferAttribute(position, i);
    if (!directions.some(d => d.equals(v))) directions.push(v);
  }
  return directions;
}

function batch() {
  const positions = [], colors = [], uvs = [], indices = [];
  return {
    vertex(p, color, u, v) {
      colors.push(color.r, color.g, color.b);
      uvs.push(u, v);
      return positions.push(p.x, p.y, p.z) / 3 - 1;
    },
    quad(a, b, c, d) { indices.push(a, b, c, a, c, d); },
    addTo(root, name, material) {
      if (!indices.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      if (material.isMeshStandardMaterial) geo.computeVertexNormals();
      material.userData._disposableCampusMat = true;
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = name;
      mesh.receiveShadow = false;
      root.add(mesh);
    }
  };
}

// Join successive rings along the limb. The child starts inside the parent's
// last ring so bends and the fork don't leave gaps or expose cylinder caps.
function limb(wood, points, radii, bark, sides, whiteTill = -1) {
  const tangent = new Vector3(), across = new Vector3(), normal = new Vector3();
  const limewash = new Color('#f8f4eb');
  let distance = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    tangent.subVectors(points[Math.min(i+1, points.length-1)], points[Math.max(i-1, 0)]).normalize();
    if (i === 0) across.set(Math.abs(tangent.x) > .85 ? 0 : 1, 0, Math.abs(tangent.x) > .85 ? 1 : 0);
    normal.crossVectors(tangent, across).normalize();
    across.crossVectors(normal, tangent).normalize();
    if (i) distance += points[i-1].distanceTo(p);
    for (let j = 0; j <= sides; j++) {
      const a = j * tau / sides;
      const v = p.clone().addScaledVector(across, radii[i]*Math.cos(a)).addScaledVector(normal, radii[i]*Math.sin(a));
      const index = wood.vertex(v, i <= whiteTill ? limewash : bark, j/sides, distance/2);
      if (i && j) wood.quad(index-sides-2, index-sides-1, index, index-1);
    }
  }
}

const greens = {
  broad: ['#21543c', '#aed365'],
  tall: ['#426444', '#cddf6e'],
  dark: ['#164136', '#85b853'],
  cedar: ['#244841', '#7fa373'],
  lime: ['#537430', '#c9d95d'],
  copper: ['#5b303c', '#cc7351'],
};

export function createTreeBatch(root) {
  const wood = batch(), leaves = batch(), shade = batch();
  const axes = canopyDirections();
  const white = new Color('#f2eee5');

  // Sprigs extend out from the actual tips, in fixed 3D orientations. Baking
  // the crown light into the vertices avoids sheets changing shade as we turn.
  function spray(tip, size, count, tint, light, rand, flat = false) {
    const spin = rand() * tau, start = Math.floor(rand() * axes.length);
    const dark = new Color(greens[tint][0]), bright = new Color(greens[tint][1]);
    for (let i = 0; i < count; i++) {
      const axis = axes[(start+i*5)%axes.length].clone().applyAxisAngle(up, spin);
      axis.y = flat ? axis.y*.35 - .08 : axis.y*.86 + .33;
      axis.normalize();
      const across = new Vector3().crossVectors(axis, up).normalize()
        .applyAxisAngle(axis, (rand()-.5)*2.4);
      const length = size * (.84 + rand()*.36);
      across.multiplyScalar(length*(.43+rand()*.21));
      const base = tip.clone().addScaledVector(axis, -.12*length);
      const end = base.clone().addScaledVector(axis, length);
      const value = light + (rand()-.5)*.36 + axis.y*.17 - axis.x*.09 + axis.z*.12;
      const low = dark.clone().lerp(bright, Math.max(0, value-.37)).multiplyScalar(.64);
      const high = dark.clone().lerp(bright, THREE.MathUtils.clamp(value+.16, 0, 1));
      const u = rand()<.5 ? 0 : .5, v = rand()<.5 ? 0 : .5;
      const a = leaves.vertex(base.clone().sub(across), low, u, v);
      leaves.vertex(base.add(across), low, u+.5, v);
      leaves.vertex(end.clone().add(across), high, u+.5, v+.5);
      leaves.vertex(end.sub(across), high, u, v+.5);
      leaves.quad(a, a+1, a+2, a+3);
    }
  }

  // The walk renderer has no shadow map. Project dappled canopy shadows
  // down-sun and split them at the two grade breaks of the entrance ramp.
  function shadowPatch(cx, cz, width, surface) {
    const z0 = cz-width, z1 = cz+width;
    const rows = [z0, ...[37,47].filter(t => t>z0 && t<z1), z1];
    for (const [i, t] of rows.entries()) {
      const y = surface === undefined ? terrainElevation(cx,t)-.071 : surface+.025;
      const a = shade.vertex(new Vector3(cx-width,y,t), white, 0, (t-z0)/(2*width));
      shade.vertex(new Vector3(cx+width,y,t), white, 1, (t-z0)/(2*width));
      if (i) shade.quad(a-2,a,a+1,a-1);
    }
  }

  function tree(x, y, z, r, h, kind, wash = false, perch = false) {
    const rand = randomSource(Math.round(x*75241 + z*34613));
    const origin = new Vector3(x,y,z);
    const point = (a,d,t) => radial(a,d*r,t*h).add(origin);
    const phase = rand()*tau;
    const bark = new Color('#786956').multiplyScalar(.84+rand()*.4);
    const tall = kind==='tall', cedar = kind==='cedar', compact = kind==='dark';
    const radius = (.034*r+.009*h)*(.82+rand()*.27);
    const fork = (tall ? .29 : compact ? .14 : .19) + rand()*.09;
    const split = point(phase+.54,.05+rand()*.085,fork);
    const knee = origin.clone().lerp(split,.52).add(radial(phase-1,r*.022,0));
    const trunk = [origin.clone().addScaledVector(up,-.32),origin.clone().addScaledVector(up,.19)];
    const radii = [1.78*radius,1.13*radius];
    if (wash) {
      const edge = Math.min(.94+rand()*.27,h*fork*.83);
      for (const height of [edge-.016,edge]) {
        trunk.push(knee.clone().lerp(split,2*height/(h*fork)-1));
        radii.push(radius);
      }
    } else {
      trunk.push(knee);
      radii.push(radius);
    }
    trunk.push(split);
    radii.push(.85*radius);
    shadowPatch(x+h*.23,z-h*.33,r*1.29);
    // A low, nearly horizontal bough on the path-facing side of the tree.
    // Return its upper surface so the paws track the same geometry.
    let run;
    if(perch){
      const side=Math.sign(x);
      const anchor=knee.clone().lerp(split,.21);
      const start=new Vector3(x-side*.67,y+2.08,z+.18);
      const end=new Vector3(x-side*2.62,y+2.28,z+.88);
      const tip=end.clone().add(new Vector3(-side*.47,.33,.25));
      limb(wood,[anchor,start,end,tip],[.14,.128,.091,.027],bark,10);
      run=[start.addScaledVector(up,.119),end.addScaledVector(up,.082)];
    }
    const raised = y > terrainElevation(x,z);
    shadowPatch(x,z,raised ? 1 : 1.45,raised ? y : undefined);

    if (cedar) {
      const peak = point(phase,.14,.98);
      limb(wood,[...trunk,peak],[...radii,.018],bark,9);
      for (let i=0; i<34; i++) {
        const t=i/34, a=phase+i*2.4, reach=(1-.82*t)*(.65+rand()*.16);
        const from=split.clone().lerp(peak,t);
        const mid=from.clone().add(radial(a,reach*r*.60,.04*h));
        const end=from.clone().add(radial(a+.11,reach*r,(.018+rand()*.055)*h));
        limb(wood,[from,mid,end],[radius*.35,radius*.18,.018],bark,4);
        spray(mid,r*.54*(1-.55*t),5,kind,.18+.54*t,rand,true);
        spray(end,r*.49*(1-.55*t),5,kind,.24+.59*t,rand,true);
      }
      spray(peak,r*.28,7,kind,.72,rand);
      return;
    }

    const arms = compact ? 7 : 5;
    const crown = compact ? .78 : tall ? .56 : .62;
    const light = rand()*.26-.10;
    const lean = radial(phase,.22*r*rand(),0);
    const spiral = rand()<.5 ? 1 : -1;
    let joint = split;
    for (let i=0; i<arms; i++) {
      const t=i/arms, a=phase+spiral*i*2.4+rand()*.69;
      const next = point(a+1.8,.05+rand()*.045,fork+(.84-fork)*(i+1)/arms).addScaledVector(lean,t);
      trunk.push(next);
      radii.push(radius*(.82-.72*(i+1)/arms));
      const reach = (.61+rand()*.25)*(1-(compact ? .68 : .42)*t);
      const level = fork+.20+(.85-fork-.20)*t + rand()*.067;
      const hub = point(a,reach*.68,level).addScaledVector(lean,t);
      const elbow = joint.clone().lerp(hub,.56).add(radial(a+1.4,r*(rand()-.5)*.14,h*(rand()-.5)*.066));
      const scale = radius*(1-.73*t);
      limb(wood,[joint,elbow,hub],[scale*.65,scale*.43,scale*.245],bark,6);
      for (const side of [-1,0,1]) {
        const angle = a+side*(.35+rand()*.31);
        const tip = point(angle,reach*(side ? .94 : 1.14),level+.014+rand()*.14).addScaledVector(lean,t);
        const bend = hub.clone().lerp(tip,.56).add(radial(angle+.9,.041*r,-.018*h));
        limb(wood,[hub,bend,tip],[scale*.24,scale*.15,.008],bark,4);
        spray(tip,r*crown,compact ? 8 : 6,kind,light+.15+t*.55+rand()*.17,rand);
      }
      joint = next;
    }
    limb(wood,trunk,radii,bark,9,wash ? 2 : -1);
    spray(joint,r*crown,9,kind,light+.72,rand);
    return run;
  }

  function shrub(x,y,z,r,h,kind='dark') {
    const rand = randomSource(Math.round(x*74123 + z*8321));
    for (let i=0; i<6; i++) {
      const tip = radial(i*2.4,i===5 ? 0 : r*.43,y+h*(i===5 ? .65 : .19+rand()*.17));
      tip.x+=x; tip.z+=z;
      spray(tip,r*.99,8,kind,i===5 ? .58 : .16+rand()*.28,rand);
    }
    shadowPatch(x,z,r,y);
  }

  function finish() {
    const opts = {vertexColors:true};
    wood.addTo(root, '文昌·树干与分枝', new THREE.MeshStandardMaterial({...opts, map:barkMap(), roughness:1}));
    leaves.addTo(root, '文昌·镂空枝叶', new THREE.MeshBasicMaterial({
      ...opts, map:leafAtlas(), alphaTest:.34, side:THREE.DoubleSide, toneMapped:false
    }));
    shade.addTo(root, '文昌·树荫', new THREE.MeshBasicMaterial({
      map:shadeMap(), transparent:true, opacity:.46, depthWrite:false, toneMapped:false
    }));
  }
  return {tree, shrub, finish};
}
