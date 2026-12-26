import { PAL } from '../palette.js';

function textBars(pb, x, y, widths, color, height = 2, gap = 1) {
  let cx = x;
  for (const w of widths) {
    pb.rect(cx, y, w, height, color);
    cx += w + gap;
  }
}

/** The Strokes — First Impressions of Earth poster (46 x 52 at ox,oy). */
export function drawStrokesPoster(pb, ox, oy) {
  const W = 46;
  const H = 52;
  // Frame
  pb.rect(ox, oy, W, H, PAL.frameDark);
  pb.rect(ox + 1, oy + 1, W - 2, H - 2, '#3c2b3c');
  pb.hline(ox + 1, ox + W - 2, oy + 1, '#6a4a52');
  pb.vline(ox + 1, oy + 1, oy + H - 2, '#6a4a52');
  pb.hline(ox + 1, ox + W - 2, oy + H - 2, '#1d1524');
  pb.vline(ox + W - 2, oy + 1, oy + H - 2, '#1d1524');
  // Paper
  const px = ox + 3;
  const py = oy + 3;
  const pw = W - 6;
  const ph = H - 6;
  pb.rect(px, py, pw, ph, PAL.posterBg);
  // Subtle blue-black vertical bands
  for (let i = 0; i < 4; i += 1) {
    pb.rect(px + 2 + i * 10, py, 3, ph, '#131a33');
  }
  pb.rect(px, py, pw, 10, '#0d1226');
  pb.rect(px, py + ph - 12, pw, 12, '#0c1022');

  // "THE STROKES" in blocky red pixel type
  const tx = px + 4;
  textBars(pb, tx, py + 4, [4, 1, 3, 1, 4, 1, 4, 1, 3, 1, 4, 1, 3, 1, 3], PAL.posterRed, 3, 1);
  pb.rect(tx + 24, py + 8, 9, 1, '#b63a37');
  pb.rect(tx + 1, py + 8, 5, 1, '#b63a37');

  // Luminous veil ("Ohne Titel" homage)
  const bands = [
    [17, 8, 29, '#f6d58c'],
    [19, 5, 35, PAL.posterRed],
    [21, 4, 37, '#c93d38'],
    [23, 7, 33, PAL.posterOrange],
    [25, 4, 38, '#f6d58c'],
    [27, 6, 34, PAL.posterRed],
    [29, 8, 32, PAL.posterOrange],
    [31, 4, 37, '#f6d58c'],
    [33, 6, 35, PAL.posterRed],
    [35, 7, 31, PAL.posterOrange],
    [37, 10, 26, '#f6d58c'],
  ];
  for (let i = 0; i < bands.length; i += 1) {
    const [by, bx, bw, color] = bands[i];
    pb.rect(px + bx, py + by, bw, 2, color);
    // ragged brush edges
    if (i % 2 === 0) {
      pb.px(px + bx - 1, py + by, '#7f3340');
      pb.px(px + bx + bw, py + by + 1, '#7f3340');
    } else {
      pb.px(px + bx + bw, py + by, '#7f3340');
      pb.px(px + bx - 1, py + by + 1, '#7f3340');
    }
  }
  // Dither halo around the veil
  for (let yy = 15; yy <= 40; yy += 1) {
    for (let xx = 2; xx < pw - 2; xx += 1) {
      if ((xx + yy) % 3 !== 0) continue;
      const above = yy >= 17 && yy <= 38;
      if (above && ((xx === 3 || xx === 4) || (xx === pw - 4 || xx === pw - 5))) {
        pb.px(px + xx, py + yy, '#4a2638');
      }
    }
  }

  // Lower typography
  textBars(pb, px + 7, py + 42, [8, 4, 12], '#d9574d', 2, 1);
  textBars(pb, px + 11, py + 45, [5, 9, 4], '#a84444', 1, 1);
  pb.rect(px + 15, py + 48, 8, 1, '#7e343e');

  // Glass sheen
  for (let i = 0; i < 16; i += 1) pb.px(px + 5 + i + 4, py + 4 + i, '#ffffff', 0.07);
}

const PRINT_STYLES = [
  // 0: arch & plant
  (pb, x, y, w, h) => {
    pb.rect(x, y, w, h, '#d9c8ad');
    pb.ellipse(x + w / 2, y + h * 0.46, w * 0.3, h * 0.34, '#c67a5e');
    pb.rect(x + Math.round(w * 0.28), y + Math.round(h * 0.46), Math.round(w * 0.44), Math.round(h * 0.28), '#c67a5e');
    pb.ellipse(x + w / 2, y + h * 0.46, w * 0.22, h * 0.26, '#e8b083');
    pb.line(x + w / 2, y + h * 0.72, x + w / 2, y + h * 0.48, '#3f5a45', 1);
    pb.ellipse(x + w * 0.36, y + h * 0.54, 2, 1, '#4f6b50');
    pb.ellipse(x + w * 0.64, y + h * 0.58, 2, 1, '#4f6b50');
    pb.ellipse(x + w * 0.4, y + h * 0.42, 2, 1, '#6f8763');
    pb.rect(x + Math.round(w * 0.3), y + Math.round(h * 0.76), Math.round(w * 0.4), Math.round(h * 0.1), '#8a5b49');
  },
  // 1: text card
  (pb, x, y, w, h) => {
    pb.rect(x, y, w, h, '#38243d');
    textBars(pb, x + 3, y + 4, [w - 8, w - 11], '#e9dcc5', 1, 1);
    textBars(pb, x + 3, y + 8, [w - 7, w - 12, w - 9], '#d9c8ad', 1, 1);
    textBars(pb, x + 3, y + 12, [w - 9, w - 10], '#b9a58f', 1, 1);
    pb.circle(x + w - 5, y + h - 5, 3, '#e06a5a');
    pb.px(x + w - 6, y + h - 6, '#f6a08e');
  },
  // 2: night sky
  (pb, x, y, w, h) => {
    pb.rect(x, y, w, h, '#1e2448');
    pb.rect(x, y + Math.round(h * 0.55), w, Math.round(h * 0.45), '#2b315f');
    pb.ellipse(x + w * 0.68, y + h * 0.3, 3, 3, '#f4dfa0');
    pb.ellipse(x + w * 0.74, y + h * 0.27, 2, 2, '#1e2448');
    const stars = [[3, 3], [7, 6], [13, 3], [5, 11], [15, 10], [10, 15], [3, 15]];
    for (const [sx, sy] of stars) pb.px(x + sx, y + sy, '#f7e6b4');
    pb.poly([[x + 1, y + h - 2], [x + Math.round(w * 0.35), y + Math.round(h * 0.62)], [x + Math.round(w * 0.6), y + h - 2]], '#141936');
    pb.poly([[x + Math.round(w * 0.4), y + h - 2], [x + Math.round(w * 0.72), y + Math.round(h * 0.7)], [x + w - 1, y + h - 2]], '#111530');
  },
  // 3: botanical print
  (pb, x, y, w, h) => {
    pb.rect(x, y, w, h, '#c9b99d');
    pb.line(x + w / 2, y + 2, x + w / 2, y + h - 3, '#405a44', 1);
    for (let i = 0; i < 4; i += 1) {
      const ly = y + 4 + i * Math.round((h - 8) / 4);
      const side = i % 2 === 0 ? -1 : 1;
      pb.ellipse(x + w / 2 + side * 3, ly, 3, 2, i % 2 === 0 ? '#6f8a61' : '#547158');
      pb.px(x + w / 2 + side * 4, ly - 1, '#9db58a');
    }
    pb.ellipse(x + w / 2, y + h - 4, 3, 2, '#b06a54');
  },
  // 4: sunset print
  (pb, x, y, w, h) => {
    pb.rect(x, y, w, h, '#d68b7f');
    pb.rect(x, y + Math.round(h * 0.45), w, Math.round(h * 0.2), '#e9ad8a');
    pb.rect(x, y + Math.round(h * 0.65), w, Math.round(h * 0.35), '#5b4468');
    pb.ellipse(x + w / 2, y + h * 0.42, 4, 4, '#f8d29b');
    pb.rect(x + 2, y + Math.round(h * 0.66), w - 4, 1, '#f1b98b');
    pb.rect(x + 4, y + Math.round(h * 0.74), w - 8, 1, '#c88d8a');
  },
  // 5: cat portrait
  (pb, x, y, w, h) => {
    pb.rect(x, y, w, h, '#d9cfe0');
    pb.circle(x + w / 2, y + h * 0.55, 5, '#4a3f5e');
    pb.poly([[x + w / 2 - 5, y + h * 0.45], [x + w / 2 - 4, y + h * 0.28], [x + w / 2 - 1, y + h * 0.42]], '#4a3f5e');
    pb.poly([[x + w / 2 + 5, y + h * 0.45], [x + w / 2 + 4, y + h * 0.28], [x + w / 2 + 1, y + h * 0.42]], '#4a3f5e');
    pb.rect(x + w / 2 - 3, y + Math.round(h * 0.52), 1, 1, '#f3d98b');
    pb.rect(x + w / 2 + 2, y + Math.round(h * 0.52), 1, 1, '#f3d98b');
    pb.px(x + w / 2, y + Math.round(h * 0.58), '#d99a9a');
  },
  // 6: abstract grid
  (pb, x, y, w, h) => {
    pb.rect(x, y, w, h, '#1d3a44');
    pb.rect(x + 2, y + 2, w - 4, h - 4, '#274c55');
    pb.rect(x + 3, y + 3, Math.round(w * 0.4), Math.round(h * 0.35), '#e0a85c');
    pb.rect(x + Math.round(w * 0.55), y + Math.round(h * 0.42), Math.round(w * 0.32), Math.round(h * 0.4), '#d96e5a');
    pb.oval = null;
    pb.circle(x + Math.round(w * 0.35), y + Math.round(h * 0.72), 2, '#ead9b5');
  },
];

/** Small framed art print. Outer size w x h, frame 2px. */
export function drawSmallPrint(pb, x, y, w, h, style = 0) {
  pb.rect(x, y, w, h, PAL.frameDark);
  pb.rect(x + 1, y + 1, w - 2, h - 2, '#43303e');
  pb.hline(x + 1, x + w - 2, y + 1, '#6a4a52');
  pb.vline(x + 1, y + 1, y + h - 2, '#6a4a52');
  pb.rect(x + 2, y + 2, w - 4, h - 4, '#d9c8ad');
  const painter = PRINT_STYLES[style % PRINT_STYLES.length];
  painter(pb, x + 2, y + 2, w - 4, h - 4);
  // glass sheen
  pb.px(x + 4, y + 4, '#ffffff', 0.25);
  pb.px(x + 5, y + 4, '#ffffff', 0.15);
  // pin
  pb.px(x + Math.floor(w / 2), y - 1, '#c9a86a');
}
