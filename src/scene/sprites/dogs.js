import { PAL } from '../palette.js';

const INNER_W = 44;
const INNER_H = 32;

function petalRing(pb, ox, oy, cx, cy, radius, count, color, hi, shade, tilt = 0) {
  // Shaded back petals first, bright petals on top for a hand-painted feel.
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + tilt + (pass === 1 ? 0.12 : 0);
      const px = Math.round(ox + cx + Math.cos(a) * radius);
      const py = Math.round(oy + cy + Math.sin(a) * radius * 0.9);
      const rx = pass === 0 ? 4 : 3;
      const ry = pass === 0 ? 4 : 3;
      pb.ellipse(px, py, rx, ry, pass === 0 ? shade : color);
      if (pass === 1) {
        pb.ellipse(px - 1, py - 1, 2, 2, color);
        pb.px(px - 1, py - 2, hi);
        pb.px(px - 2, py - 1, hi);
      }
    }
  }
}

function eye(pb, x, y) {
  pb.rect(x, y, 2, 2, PAL.dogEye);
  pb.px(x, y, '#f4ead8');
}

/** Paints the three dogs into a 44x32 inner area at (ox, oy). */
function paintDogs(pb, ox, oy) {
  const x = (n) => ox + n;
  const y = (n) => oy + n;

  // Sky
  for (let row = 0; row < 22; row += 1) {
    const t = row / 21;
    for (let col = 0; col < INNER_W; col += 1) {
      const dither = (col + row) % 3 === 0;
      let c = t < 0.5 ? (t * 2 > ((col & 3) + 0.5) / 4 ? PAL.dogSkyBottom : PAL.dogSkyTop) : t > 0.8 ? PAL.dogSkyBottom : (t > ((row & 3) + 0.5) / 4 + 0.4 ? PAL.dogSkyBottom : PAL.dogSkyTop);
      if (dither && t > 0.45) c = '#8cc4da';
      pb.px(x(col), y(row), c);
    }
  }
  // Soft cloud wisps
  pb.rect(x(3), y(4), 9, 2, '#b9dcea');
  pb.rect(x(5), y(3), 5, 1, '#c9e6ef');
  pb.rect(x(29), y(3), 10, 2, '#b9dcea');
  pb.rect(x(32), y(2), 5, 1, '#c9e6ef');

  // Meadow base
  for (let row = 17; row < INNER_H; row += 1) {
    const t = (row - 17) / (INNER_H - 18);
    for (let col = 0; col < INNER_W; col += 1) {
      const n = (col * 7 + row * 13) % 11;
      let c = t > 0.55 ? PAL.dogGrassDark : '#7d9440';
      if (n < 3) c = PAL.dogGrassLight;
      if (n > 8) c = '#4e6a33';
      pb.px(x(col), y(row), c);
    }
  }
  // Grass blades at horizon
  for (let col = 0; col < INNER_W; col += 2) {
    const h = 1 + ((col * 5) % 4);
    pb.vline(x(col), y(18 - h), y(17), col % 4 === 0 ? PAL.dogGrassLight : '#8e9a47');
  }

  // ---- Dog B: white / grey dog with yellow flower (back right) ----
  petalRing(pb, ox, oy, 31, 11, 10.2, 9, PAL.dogFlowerYellow, PAL.dogFlowerYellowHi, PAL.dogFlowerOrange, 0.35);
  pb.ellipse(x(32), y(25), 7, 7, PAL.dogGreyWhiteShade);
  pb.ellipse(x(31), y(24), 6, 6, PAL.dogGreyWhite);
  pb.ellipse(x(31), y(11), 6, 5, PAL.dogGreyWhite);
  // Brown-grey ears
  pb.ellipse(x(24), y(12), 2, 4, PAL.dogGreyWhiteShade);
  pb.ellipse(x(38), y(12), 2, 4, '#7c6757');
  pb.ellipse(x(25), y(12), 1, 2, '#9a826b');
  // Forehead patch
  pb.ellipse(x(29), y(8), 3, 3, '#b7a38e');
  pb.ellipse(x(30), y(8), 2, 2, '#8c7562');
  // Eyes
  eye(pb, x(27), y(10));
  eye(pb, x(33), y(10));
  pb.px(x(27), y(12), '#c9b8a2');
  pb.px(x(34), y(12), '#c9b8a2');
  // Muzzle + nose
  pb.ellipse(x(31), y(14), 3, 2, PAL.dogGreyWhiteHi);
  pb.rect(x(30), y(12), 3, 2, PAL.dogNose);
  pb.px(x(31), y(14), PAL.dogNose);
  pb.hline(x(30), x(32), y(15), '#8c6a5c');

  // ---- Dog A: brown dog with yellow flower (front left) ----
  petalRing(pb, ox, oy, 13, 15, 11, 9, PAL.dogFlowerYellow, PAL.dogFlowerYellowHi, PAL.dogFlowerOrange, 0.15);
  // Body
  pb.ellipse(x(13), y(30), 8, 7, PAL.dogBrownShade);
  pb.ellipse(x(12), y(28), 7, 6, PAL.dogBrown);
  pb.ellipse(x(10), y(26), 4, 4, PAL.dogBrownHi);
  // Ears
  pb.ellipse(x(6), y(16), 2, 4, '#5f3422');
  pb.ellipse(x(20), y(16), 2, 4, '#5f3422');
  // Head
  pb.ellipse(x(13), y(15), 6, 6, PAL.dogBrown);
  pb.ellipse(x(12), y(13), 5, 4, PAL.dogBrownHi);
  pb.ellipse(x(15), y(18), 4, 3, '#b8743f');
  // Eyes
  eye(pb, x(10), y(14));
  eye(pb, x(16), y(14));
  pb.px(x(10), y(16), '#d09a66');
  pb.px(x(16), y(16), '#d09a66');
  // Muzzle and nose
  pb.ellipse(x(13), y(19), 3, 2, '#7d4a2c');
  pb.rect(x(12), y(17), 3, 2, PAL.dogNose);
  pb.px(x(13), y(19), PAL.dogNose);
  pb.hline(x(12), x(14), y(20), '#3d2620');
  pb.px(x(15), y(20), PAL.dogTongue);

  // ---- Dog C: small grey terrier with pink flower (front right) ----
  petalRing(pb, ox, oy, 36, 24, 8.2, 9, PAL.dogFlowerPink, PAL.dogFlowerPinkHi, '#d97f88', 0.55);
  // Body (mostly hidden by petals and grass)
  pb.ellipse(x(36), y(31), 5, 4, PAL.dogTerrierShade);
  // Ears
  pb.ellipse(x(31), y(22), 2, 3, PAL.dogTerrierShade);
  pb.ellipse(x(40), y(22), 2, 3, PAL.dogTerrierShade);
  // Head
  pb.ellipse(x(36), y(24), 5, 4, PAL.dogTerrier);
  pb.ellipse(x(35), y(23), 4, 3, PAL.dogTerrierHi);
  pb.ellipse(x(36), y(26), 3, 2, '#b4aea3');
  // Terrier moustache/beard
  pb.rect(x(34), y(27), 5, 2, '#8f8a82');
  pb.px(x(33), y(27), '#c7c1b4');
  pb.px(x(39), y(27), '#c7c1b4');
  // Eyes
  eye(pb, x(34), y(23));
  eye(pb, x(38), y(23));
  // Nose
  pb.rect(x(35), y(25), 3, 2, PAL.dogNose);
  pb.px(x(36), y(27), PAL.dogNose);

  // Foreground grass + wildflowers
  for (let col = 0; col < INNER_W; col += 1) {
    const n = (col * 13 + 5) % 17;
    const h = n < 5 ? 3 : n < 10 ? 2 : 1;
    pb.vline(x(col), y(INNER_H - 1 - h), y(INNER_H - 1), n % 2 ? '#506e36' : '#75903f');
  }
  const flowerDots = [
    [2, 27, '#7f6fd6'], [4, 29, '#f2c94c'], [9, 30, '#e77c8f'], [20, 29, '#7f6fd6'],
    [24, 31, '#f2c94c'], [28, 28, '#f2c94c'], [41, 30, '#e77c8f'], [1, 23, '#8b7ae0'],
    [17, 31, '#e77c8f'], [26, 28, '#7f6fd6'], [43, 26, '#f2c94c'],
  ];
  for (const [fx, fy, color] of flowerDots) {
    pb.px(x(fx), y(fy), color);
    pb.px(x(fx + 1), y(fy), color);
    pb.px(x(fx), y(fy + 1), '#3f5a33');
  }
}

/** Framed photo of the three dogs. (ox, oy) is the top-left of the 50x38 frame. */
export function drawDogsPhoto(pb, ox, oy) {
  // Frame with bevel
  pb.rect(ox, oy, 50, 38, PAL.frameWood);
  pb.frame(ox, oy, 50, 38, PAL.frameDark);
  pb.line(ox + 1, oy + 1, ox + 48, oy + 1, PAL.frameWoodHi);
  pb.line(ox + 1, oy + 1, ox + 1, oy + 36, PAL.frameWoodHi);
  pb.line(ox + 2, oy + 36, ox + 48, oy + 36, PAL.frameWoodShade);
  pb.line(ox + 48, oy + 2, ox + 48, oy + 36, PAL.frameWoodShade);
  // Cream mat + inner shadow
  pb.rect(ox + 3, oy + 3, 44, 32, PAL.paperCream);
  pb.frame(ox + 2, oy + 2, 46, 34, '#c9b18e');
  // Organic shapes (petals, dog bodies, grass) are clipped to the 44x32 inner
  // area so they never spill over the mat or the frame.
  const previousClip = pb.clip;
  pb.setClip(ox + 3, oy + 3, INNER_W, INNER_H);
  paintDogs(pb, ox + 3, oy + 3);
  pb.clip = previousClip;
  // Glass highlight (subtle diagonal)
  for (let i = 0; i < 14; i += 1) {
    pb.px(ox + 6 + i + 6, oy + 5 + i, '#ffffff', 0.12);
  }
  // Nail
  pb.px(ox + 25, oy - 1, '#2a1e2e');
  pb.px(ox + 25, oy, '#2a1e2e');
}
