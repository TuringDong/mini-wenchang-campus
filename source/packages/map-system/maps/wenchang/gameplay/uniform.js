import { LinearMipmapLinearFilter } from '../../../../../vendor/three/build/three.module.js';
import { SKIN_ATLAS_SIZE, SKIN_TILES } from '../../../../avatar-studio/src/pixel-human-skin.js';

const white = '#f6f6f3', shade = '#d4d9df', fold = '#acb4bf';
const red = '#d71932', darkRed = '#a51126', ink = '#191a21';

// 曲靖一中教育发展基金会「珠源启航」活动照 https://www.qjyzef.net/2
// 保留原图集的 UV 和骨骼，用更细的像素绘制校徽和背字。
export function wearWenchangUniform(player, badge) {
  const texture = player.human.userData.parts.skinTex;
  const canvas = texture.image;
  const scale = 8;
  canvas.width = canvas.height = SKIN_ATLAS_SIZE * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // 取消预设编号，让控制器使用自定义颜色并同步短发剪影。
  player.setOutfit({
    hdCharId: null, hairStyle: 'short', hairColor: '#231e20',
    shirtColor: white, sleeveColor: red, pantsColor: '#191a20', shoeColor: '#e6e8eb',
  });

  function panel(name, paint) {
    const [x, y, w, h] = SKIN_TILES[name];
    ctx.save();
    ctx.translate(x, y);
    paint(w, h);
    ctx.restore();
  }
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  for (const face of ['front', 'back', 'side']) {
    panel('torso_' + face, (w, h) => {
      rect(white, 0, 0, w, h);
      rect(shade, 0, 0, 1, h);
      rect(shade, w - 1, 0, 1, h);
      rect(shade, 0, h - 2, w, 2);
      rect(fold, 0, h - 1, w, 1);
      rect(red, 0, 0, w, 6);
      rect(darkRed, 0, 5.5, w, .5);
      rect(ink, 0, 6, w, .25);
      if (face === 'side') return;
      rect(ink, 4, 0, 8, 2);
      if (face === 'back') {
        ctx.fillStyle = ink;
        ctx.font = '900 3.5px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('QUYIZHONG', 8, 9.5, 13);
        rect(shade, 2, 15, 1, 3);
        rect(shade, 13, 14, 1, 4);
      } else {
        rect(shade, 7.5, 0, 1, h);
        rect(ink, 7.75, 0, .5, h);
        rect(fold, 7.5, 2, 1, 1.5);
        // 斜插袋
        for (let i = 0; i < 3; i++) {
          rect(fold, 3 - i * .5, 13 + i, .75, 1);
          rect(fold, 12 + i * .5, 13 + i, .75, 1);
        }
      }
    });
  }
  panel('torso_top', (w, h) => {
    rect(red, 0, 0, w, h);
    rect(ink, 4, 0, 8, h);
  });
  // 左右臂共用图块。上臂的红色沿袖侧延伸到袖口。
  for (const part of ['up', 'lo']) {
    for (const face of ['f', 's']) {
      panel('arm_' + part + '_' + face, (w, h) => {
        rect(red, 0, 0, w, h);
        rect(darkRed, w - 1, 0, 1, h);
        const start = part === 'up' ? 10 : 0;
        if (face === 'f') {
          if (part === 'up') {
            rect(white, 2, 8, 2, 2);
            rect(white, 1, 9, 4, 1);
          }
          rect(white, 0, start, w, h - start);
          rect(shade, 0, start, 1, h - start);
        } else {
          rect(shade, 0, start, 1, h - start);
          rect(shade, w - 1, start, 1, h - start);
        }
        if (part === 'lo') rect(ink, 0, h - 1.5, w, 1.5);
      });
    }
  }
  panel('hem_front', w => rect(ink, 0, 0, w, 2));
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.needsUpdate = true;

  function drawBadge() {
    panel('torso_front', () => {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.globalCompositeOperation = 'multiply';
      // 躯干 UV 的横纵像素在模型上不等宽，纵向补偿以保持校徽为圆形。
      ctx.drawImage(badge, 9.25, 6.75, 4.75, 5.875);
    });
    texture.needsUpdate = true;
  }
  if (badge.naturalWidth) drawBadge();
  else badge.addEventListener('load', drawBadge, { once: true });
}
