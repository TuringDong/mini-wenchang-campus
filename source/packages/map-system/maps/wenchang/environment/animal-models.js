import * as THREE from '../../../../../vendor/three/build/three.module.js';

const cream = '#fff0cf', ink = '#211a22', white = '#fff9ee';
const sides = [-1, 1];

// The animals face local +Z. Keep their joint hierarchies off the render tree
// and copy the posed parts into three shared draw calls, including contact shade.
function joint(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Object3D();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

export function animalBatch(root) {
  const poses = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({flatShading:true, roughness:.95});
  const shade = new THREE.MeshBasicMaterial({
    transparent:true, vertexColors:true, depthWrite:false, color:'#332522', opacity:.52,
  });
  coat.userData._disposableCampusMat = shade.userData._disposableCampusMat = true;
  const disc = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI/2);
  const rgba = new THREE.BufferAttribute(new Float32Array(disc.attributes.position.count*4), 4);
  for (let i=0; i<rgba.count; i++) rgba.setXYZW(i, 1, 1, 1, i === 0 ? 1 : 0);
  disc.setAttribute('color', rgba);

  const batches = [];
  function primitive(name, geometry, material) {
    const parts = [];
    batches.push({name, geometry, material, parts});
    return (parent, color, x, y, z, w, h, d, pitch = 0, roll = 0) => {
      const part = joint(parent, x, y, z);
      part.scale.set(w, h, d);
      part.rotation.set(pitch, 0, roll);
      parts.push({part, color});
      return part;
    };
  }
  const oval = primitive('文昌·飞鸟、松鼠和猫', new THREE.IcosahedronGeometry(1, 1), coat);
  const point = primitive('文昌·耳尖与鸟喙', new THREE.ConeGeometry(1, 2, 5), coat);
  const shadow = primitive('文昌·动物投影', disc, shade);

  function finish() {
    const color = new THREE.Color();
    for (const batch of batches) {
      const {geometry, material, parts, name} = batch;
      const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
      mesh.name = name;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      // A flock moves beyond the bounds of its first frame.
      mesh.frustumCulled = false;
      parts.forEach(({color:tint}, i) => mesh.setColorAt(i, color.set(tint)));
      root.add(mesh);
      batch.mesh = mesh;
    }
    return () => {
      poses.updateMatrixWorld();
      for (const {mesh, parts} of batches) {
        for (let i=0; i<parts.length; i++) mesh.setMatrixAt(i, parts[i].part.matrixWorld);
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
  }
  return {poses, oval, point, shadow, finish};
}

export function makeBird({poses, oval, point}) {
  const body = joint(poses);
  const blue = '#233954', dark = '#172438', slate = '#476886';
  oval(body, blue, 0,0,0, .104,.105,.239);
  oval(body, cream, 0,-.044,.03, .094,.079,.187);
  oval(body, dark, 0,.045,.183, .095,.094,.11);
  oval(body, '#c3663f', 0,-.004,.222, .073,.057,.067);
  point(body, '#5a3b27', 0,.036,.303, .037,.074,.024, Math.PI/2);
  const wings = sides.map(side => {
    oval(body, ink, side*.08,.054,.226, .02,.021,.02);
    oval(body, white, side*.093,.062,.235, .006,.006,.006);
    oval(body, dark, side*.07,0,-.33, .046,.021,.223).rotation.y = -side*.29;
    const arm = joint(body, side*.064,.037,.032);
    oval(arm, blue, side*.167,0,0, .241,.041,.151).rotation.y = -side*.11;
    oval(arm, slate, side*.183,.011,.071, .18,.037,.101);
    oval(arm, white, side*.26,0,.02, .065,.044,.128);
    const tip = joint(arm, side*.314,0,.03);
    // Stagger the primary feathers to taper the tips back in flight.
    for (let i=0; i<4; i++) {
      oval(tip, i===0 ? blue : dark, side*(.164-.033*i),0,-.015-i*.046,
        .273-i*.041,.024,.055).rotation.y = side*(.37+i*.14);
    }
    return {side, arm, tip};
  });
  return {body, wings};
}

export function makeSquirrel({poses, oval, point, shadow}, fur) {
  const base = joint(poses);
  shadow(base, white, 0,.012,0, .086,1,.18);
  const hips = joint(base);
  const chest = joint(hips, 0,.115,-.075);
  const head = joint(chest, 0,.227,.128);
  const tail = joint(hips, 0,.116,-.13);
  const rust = '#8b381c', honey = '#e39343';
  oval(chest, fur, 0,.094,.036, .112,.179,.115,.39);
  oval(chest, cream, 0,.1,.104, .085,.139,.072,.34);
  oval(head, fur, 0,.011,0, .127,.119,.132);
  oval(head, cream, 0,-.024,.08, .098,.065,.086);
  oval(head, ink, 0,-.002,.161, .029,.021,.022);
  const feet = [];
  for (const s of sides) {
    point(head, rust, s*.071,.123,-.034, .051,.089,.042,-.19,-s*.16);
    oval(head, ink, s*.084,.032,.091, .029,.034,.029);
    oval(head, white, s*.09,.046,.111, .009,.01,.009);
    oval(hips, fur, s*.077,.104,-.083, .074,.098,.105);
    feet.push(oval(hips, rust, s*.08,.034,-.007, .048,.034,.098));
    oval(chest, fur, s*.079,.133,.133, .036,.04,.089,-.23).rotation.y = -s*.41;
  }
  oval(chest, '#cf782e', 0,.108,.208, .048,.057,.048);
  oval(chest, '#623625', 0,.139,.208, .054,.029,.055);
  // Broad plume with a curled tip, pivoting at the base of the spine.
  oval(tail, rust, 0,.07,-.079, .077,.089,.129,.48);
  oval(tail, fur, 0,.199,-.181, .119,.198,.132,-.23);
  oval(tail, honey, 0,.274,-.228, .081,.149,.081,.12);
  oval(tail, fur, 0,.368,-.146, .125,.12,.152,.12);
  oval(tail, honey, 0,.37,-.028, .092,.09,.097);
  return {base, hips, chest, head, tail, feet};
}

export function makeCat({poses, oval, point, shadow}, seated) {
  const base = joint(poses);
  shadow(base, white, 0,.012,0, .39,1,.55);
  const body = joint(base);
  const fur = seated ? '#e8882e' : '#292939';
  const stripe = seated ? '#9d4118' : '#1c1d28';
  const head = joint(body, 0,seated ? .484 : .395,seated ? .124 : .274);
  const eyes = joint(head, 0,.011,.135);
  const legs = [];
  if (seated) {
    oval(body, fur, 0,.237,-.035, .165,.249,.183,.44);
    oval(body, cream, 0,.282,.078, .113,.207,.105,.36);
    for (const y of [.19,.255,.32]) {
      oval(body, stripe, 0,y,(y-.225)*.4-.073, .167-1.9*(y-.225)**2,.022,.16,-.08);
    }
  } else {
    oval(body, fur, 0,.274,0, .145,.142,.32);
    oval(body, white, 0,.26,.193, .108,.137,.127);
  }
  oval(head, fur, 0,0,0, .199,.166,.169);
  if (seated) oval(head, stripe, 0,.074,.016, .019,.098,.129);
  oval(head, cream, 0,-.058,.062, .171,.106,.134);
  for (const s of sides) {
    point(head, fur, s*.125,.137,-.012, .094,.136,.082,-.11,-s*.26);
    point(head, '#eb9587', s*.129,.152,.022, .053,.082,.065,-.07,-s*.26);
    if (seated) {
      oval(head, stripe, s*.057,.074,.018, .016,.089,.114);
      oval(body, fur, s*.111,.13,-.112, .104,.127,.151);
      oval(body, fur, s*.075,.164,.126, .053,.154,.061,-.16);
      oval(body, cream, s*.079,.045,.169, .061,.045,.079);
    } else {
      for (const front of [-1,1]) {
        const leg = joint(base, s*.081,.251,front*.189);
        oval(leg, fur, 0,-.092,0, .051,.146,.061);
        const paw = oval(leg, white, 0,-.21,.012, .055,.044,.074);
        legs.push({leg, paw, side:s, front});
      }
    }
    oval(eyes, seated ? '#50765a' : '#e5b457', s*.082,0,0, .042,.049,.028);
    oval(eyes, ink, s*.08,0,.014, .027,.04,.023);
    oval(eyes, white, s*.073,.016,.031, .01,.011,.008);
    oval(head, white, s*.041,-.06,.161, .061,.043,.043);
    for (const d of [-1,1]) {
      oval(head, '#624138', s*.142,-.059+d*.018,.166, .105,.004,.004,0,s*d*.1);
    }
  }
  oval(head, '#bd6060', 0,-.038,.203, .026,.018,.015);
  const tail = joint(base, 0,seated ? .061 : .287,-.222);
  // Align the long axis of each tuft to the tangent of the curl.
  for (let i=0; i<=12; i++) {
    const t=i/12;
    const color=i===12 ? cream : i%4===2 ? stripe : fur;
    if (seated) {
      const a=t*2.45;
      oval(tail, color, .28*Math.sin(a),0,.28*(1-Math.cos(a)), .09,.055,.056).rotation.y=-a;
    } else {
      oval(tail, color, 0,t*.5,-.065-.45*t+.49*t*t, .046,.08,.046,Math.atan(-.9+1.96*t));
    }
  }
  return {base, body, eyes, head, legs, tail};
}
