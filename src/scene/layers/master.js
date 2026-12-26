import { anyFrame, wrap } from '../canvas.js';
import { quadRow } from '../geometry.js';
import { renderRoomArt } from './room-art.js';

// Coordenadas de las capas móviles en el fotograma maestro reducido a 360×240.
const SCREEN = [[50, 87], [111, 84], [118, 133], [56, 141]];
const EDITOR = [[68, 90], [110, 88], [116, 132], [74, 138]];
const CODE_COLORS = ['#7c83c2', '#5a9fd5', '#d173b9', '#e5b979', '#79bac4'];
const CITY_LIGHTS = [[313, 69], [318, 63], [335, 73], [345, 59], [346, 66]];
const BULBS = [[69, 8], [88, 12], [106, 15], [124, 10], [138, 7],
  [163, 13], [196, 10], [225, 11], [247, 17], [266, 9]];

function shadeScreen(pb, color, opacity) {
  for (let y = 84; y < 141; y += 1) {
    const [left, right] = quadRow(SCREEN, y);
    pb.hline(left, right, y, color, opacity);
  }
}

function colorSpill(pb, cx, cy, rx, ry, color, opacity, paint) {
  for (let y = Math.max(0, cy - ry); y < Math.min(pb.height, cy + ry); y += 1) {
    for (let x = Math.max(0, cx - rx); x < Math.min(pb.width, cx + rx); x += 1) {
      const falloff = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
      if (falloff > 0) paint.call(pb, x, y, color, opacity * falloff ** 2);
    }
  }
}

export function buildMasterBase(theme) {
  const pb = renderRoomArt();
  if (theme.id === 0 || theme.id === 1) {
    const off = theme.id === 0;
    // Apagar la lámpara también reduce el reflejo sobre la mesa y la taza.
    colorSpill(pb, 34, 143, 65, 70, '#4d3957', off ? 0.49 : 0.42, pb.px);
    colorSpill(pb, 32, 121, 27, 20, '#63464e', 0.97, pb.px);
    shadeScreen(pb, '#121121', off ? 1 : 0.38);
    if (off) {
      pb.line(54, 95, 83, 89, '#44415c', 1, 0.47);
      pb.line(57, 102, 93, 93, '#44415c', 1, 0.26);
    }
  } else if (theme.id === 3) {
    pb.tint('#101838', 0.25);
    pb.rect(302, 0, 58, 80, '#141b48', 0.53);
    colorSpill(pb, 89, 115, 51, 47, '#6372ce', 0.11, pb.light);
  }
  return pb;
}

// Proyección de una coordenada del editor hacia el cuadrilátero del portátil.
function editorPoint(u, v) {
  const [tl, tr, br, bl] = EDITOR;
  const leftX = tl[0] + (bl[0] - tl[0]) * v;
  const leftY = tl[1] + (bl[1] - tl[1]) * v;
  const rightX = tr[0] + (br[0] - tr[0]) * v;
  const rightY = tr[1] + (br[1] - tr[1]) * v;
  return [
    Math.round(leftX + (rightX - leftX) * u),
    Math.round(leftY + (rightY - leftY) * u),
  ];
}

function editorLine(pb, u, v, end, color, alpha = 1) {
  pb.line(...editorPoint(u, v), ...editorPoint(end, v), color, 1, alpha);
}

function drawEditor(pb, theme, phase, frame, frameCount) {
  if (theme.id === 3) {
    pb.poly(EDITOR, '#161b37');
    // Múltiplos de 12 líneas por vuelta: el patrón continúa en el empalme.
    const scroll = phase * 12;
    for (let row = 0; row < 9; row += 1) {
      const index = wrap(row + Math.floor(scroll), 12);
      const v = (row - (scroll % 1)) * 0.075 + 0.045;
      if (v < 0.035 || v > 0.63) continue;
      const start = 0.04 + (index % 3) * 0.09;
      editorLine(pb, start, v, start + 0.25 + (index % 4) * 0.075, CODE_COLORS[index % 5]);
      editorLine(pb, 0.86, v, 0.92 + (index % 2) * 0.04, '#7184b1', 0.65);
    }
    editorLine(pb, 0, 0.69, 1, '#576298', 0.7);
    for (let row = 0; row < 3; row += 1) {
      const index = wrap(row + Math.floor(phase * 6), 6);
      editorLine(pb, 0.05, 0.76 + row * 0.08, 0.33 + (index % 3) * 0.13, '#81b3ac', 0.75);
    }
  }
  const cursorCycles = Math.max(1, Math.round(frameCount / 10));
  if (frame !== 0 && (phase * cursorCycles) % 1 < 0.47) {
    const v = theme.id === 3 ? 0.91 : 0.83;
    pb.line(...editorPoint(0.4, v), ...editorPoint(0.4, v + 0.045), '#dae0ff');
  }
}

function drawBlink(pb) {
  // Solo se cubre el ojo dentro de la montura. El marco de las gafas,
  // la silueta del pelo y las pecas siguen siendo píxeles del original.
  pb.poly([[200, 100], [203, 98], [208, 96], [208, 103],
    [206, 107], [203, 109], [201, 107]], '#efad96');
  pb.line(201, 104, 204, 105, '#664051');
  pb.line(204, 105, 207, 103, '#664051');
}

export function drawMasterMotion(pb, theme, frame, frameCount) {
  const phase = frame / frameCount;
  const angle = phase * Math.PI * 2;
  if (theme.id !== 0) drawEditor(pb, theme, phase, frame, frameCount);
  if (anyFrame(frame, theme.anim.blink)) drawBlink(pb);

  BULBS.forEach(([x, y], index) => {
    const offset = index * 1.17;
    const flicker = Math.abs(Math.sin(angle + offset) - Math.sin(offset)) / 2;
    colorSpill(pb, x, y, 8, 8, '#efaa68', flicker * 0.13, pb.light);
  });
  if (theme.lamp.on) {
    const flame = (1 - Math.cos(angle * 2)) / 2;
    colorSpill(pb, 35, 124, 27, 33, '#e6a574', flame * 0.12, pb.light);
  }

  CITY_LIGHTS.forEach(([x, y], i) => {
    const amount = Math.sin(phase * Math.PI * 2 * (i % 2 + 1));
    const color = amount < 0 ? '#34365f' : '#f3bc83';
    pb.rect(x, y, 1, 2, color, Math.abs(amount) * 0.64);
  });

  // Dos hilos de vapor se desvanecen antes de volver al borde de la taza.
  for (let wisp = 0; wisp < 2; wisp += 1) {
    const rise = (phase * 2 + wisp * 0.35) % 1;
    const opacity = Math.sin(rise * Math.PI) * 0.27;
    const x = 45 + wisp * 4 + Math.round(Math.sin(rise * Math.PI * 2) * 2);
    const y = 171 - Math.round(rise * 8);
    pb.line(x, y, x + 1, y - 3, '#f2cfba', 1, opacity);
  }

  if (anyFrame(frame, theme.anim.typing)) {
    const tick = Math.floor(frame / 2) % 3;
    pb.hline(99 + tick * 3, 101 + tick * 3, 181 - tick, '#fbc8fb', 0.56);
    if (theme.anim.rightTyping) {
      pb.hline(168, 170, 171, '#d8b5ff', tick === 0 ? 0.45 : 0.15);
    }
  }
}
