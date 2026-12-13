import * as THREE from '../../../../../vendor/three/build/three.module.js';

// A private sequence keeps the same planting and textures on every visit.
export function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function texture(size, paint) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(size, size);
  paint(ctx, randomSource(13709));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Four sprigs per atlas. The root of each shoot is at (0.5, 0.88) in its tile.
// Cut the silhouette around individual leaves, including the gaps between stems.
export function leafAtlas() {
  return texture(1024, (ctx, rand) => {
    function leaf(x, y, angle, length, width) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(length, width);
      const light = Math.floor(193 + rand() * 62);
      ctx.fillStyle = `rgb(${light},${light},${light - 13})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(.22, -.66, .55, -.5, 1, -.09);
      ctx.bezierCurveTo(.65, .12, .28, .82, 0, 0);
      ctx.fill();
      ctx.fillStyle = '#344a522d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(.28, .82, .65, .12, 1, -.09);
      ctx.lineTo(.4, .03);
      ctx.fill();
      ctx.restore();
    }
    function shoot(x, y, angle, length, count, size) {
      const bend = rand() * .8 - .4;
      for (let i = 0; i < count; i++) {
        const t = i / count, a = angle + t * bend;
        const dx = Math.cos(a) * length / count, dy = Math.sin(a) * length / count;
        ctx.strokeStyle = '#918470';
        ctx.lineWidth = .002 + .004 * (1 - t);
        ctx.beginPath();
        ctx.moveTo(x, y);
        x += dx; y += dy;
        ctx.lineTo(x, y);
        ctx.stroke();
        if (i < 1) continue;
        const side = i % 2 ? -1 : 1;
        if (count > 6 && i < count - 1 && i % 4 !== 0) {
          shoot(x, y, a + side * (.66 + rand() * .54), .09 + rand() * .11, 6, size * .9);
        }
        leaf(x, y, a + (i === count - 1 ? 0 : side * (.48 + rand() * .78)),
          size * (.65 + rand() * .66), size * (.31 + rand() * .26));
      }
    }
    for (let tile = 0; tile < 4; tile++) {
      ctx.save();
      ctx.translate((tile % 2) / 2, Math.floor(tile / 2) / 2);
      ctx.scale(.5, .5);
      ctx.beginPath();
      ctx.rect(.01, .01, .98, .98);
      ctx.clip();
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * .33 + rand() * .20 - .10;
        shoot(.5, .88, a - Math.PI / 2, (.52 + rand() * .16) * (1 - .47 * Math.abs(a)),
          10 + tile % 2, .067 + tile * .006);
      }
      ctx.restore();
    }
  });
}

export function barkMap() {
  const map = texture(256, (ctx, rand) => {
    ctx.fillStyle = '#ebdfd6';
    ctx.fillRect(0, 0, 1, 1);
    for (let i = 0; i < 900; i++) {
      const x = rand(), y = rand(), h = .012 + rand() ** 3 * .34;
      ctx.fillStyle = i % 3 ? '#493a301f' : '#fffde956';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + rand() * .023, y + h * .48);
      ctx.lineTo(x + rand() * .018 - .009, y + h);
      ctx.fill();
    }
  });
  if (map) map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function shadeMap() {
  return texture(256, (ctx, rand) => {
    for (let i = 0; i < 640; i++) {
      const angle = rand() * Math.PI * 2, r = Math.sqrt(rand()) * .42;
      const x = .5 + Math.cos(angle) * r, y = .5 + Math.sin(angle) * r;
      const radius = .02 + rand() * .075;
      const fade = ctx.createRadialGradient(x, y, 0, x, y, radius);
      fade.addColorStop(0, '#24333568');
      fade.addColorStop(1, '#24333500');
      ctx.fillStyle = fade;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
}
