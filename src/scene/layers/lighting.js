import { hash01, wrap, bayer } from '../canvas.js';
import { KEYBOARD, MOUSE } from '../geometry.js';

/** Deterministic positions for all fairy-light bulbs along three strings. */
function bulbPositions() {
  const bulbs = [];
  const addString = (x0, y0, x1, y1, sag, count, tag) => {
    for (let i = 0; i < count; i += 1) {
      const u = (i + 0.5) / count;
      const x = x0 + (x1 - x0) * u;
      const y = y0 + (y1 - y0) * u + Math.sin(Math.PI * u) * sag;
      bulbs.push({ x: Math.round(x), y: Math.round(y), tag });
    }
  };
  addString(10, 12, 150, 14, 10, 8, 'top-a');
  addString(154, 13, 286, 11, 9, 8, 'top-b');
  // vertical string at the left of the window
  addString(283, 16, 285, 134, 5, 6, 'win-left');
  // across the top of the window frame
  addString(290, 10, 356, 10, 5, 4, 'win-top');
  return bulbs;
}

export const BULBS = Object.freeze(bulbPositions());

function wireY(x, x0, y0, x1, y1, sag) {
  const u = (x - x0) / (x1 - x0);
  return y0 + (y1 - y0) * u + Math.sin(Math.PI * Math.max(0, Math.min(1, u))) * sag;
}

function drawWire(pb, frame, frameCount, theme) {
  const wire = '#3a2b3c';
  const hi = '#6b4f58';
  // top string A
  for (let x = 10; x <= 150; x += 1) {
    const y = Math.round(wireY(x, 10, 12, 150, 14, 10));
    pb.px(x, y, wire);
    if (x % 5 === 0) pb.px(x, y - 1, hi, 0.5);
  }
  // top string B
  for (let x = 154; x <= 286; x += 1) {
    const y = Math.round(wireY(x, 154, 13, 286, 11, 9));
    pb.px(x, y, wire);
    if (x % 5 === 0) pb.px(x, y - 1, hi, 0.5);
  }
  // window left string
  for (let y = 16; y <= 134; y += 1) {
    const u = (y - 16) / 118;
    const x = Math.round(283 + 2 * u + Math.sin(Math.PI * u) * 5);
    pb.px(x, y, wire);
  }
  // window top string
  for (let x = 290; x <= 356; x += 1) {
    const y = Math.round(wireY(x, 290, 10, 356, 10, 5));
    pb.px(x, y, wire);
  }
  // hooks
  for (const hx of [10, 150, 154, 286]) pb.px(hx, 12, hi);
}

/** Fairy lights: wires, bulbs and warm halos. Also draws lamp light. */
export function drawFairyAndLamp(pb, frame, frameCount, theme) {
  const phase = (frame / frameCount) * Math.PI * 2;
  const f = theme.fairy;
  drawWire(pb, frame, frameCount, theme);

  // Bulbs + halos
  for (let i = 0; i < BULBS.length; i += 1) {
    const b = BULBS[i];
    const twinkle = 0.72 + 0.28 * Math.sin(phase * 2 + i * 1.37);
    const intensity = f.intensity * twinkle;
    const visible = f.intensity > 0.16;
    if (!visible) continue;
    // warm halo (ordered dither)
    const halo = 5.5 + 4.5 * intensity;
    pb.glow(b.x + 1, b.y + 2, halo, halo * 0.95, f.color, 0.34 * intensity + 0.04, 'screen');
    // socket
    pb.px(b.x, b.y - 1, '#4a3640');
    // glass bulb
    const core = twinkle > 0.55 || f.intensity > 0.7 ? '#fff3cf' : '#ffd894';
    pb.rect(b.x, b.y, 2, 3, core);
    pb.px(b.x, b.y, '#fffaf0');
    pb.px(b.x + 1, b.y + 1, f.bulbs > 0.75 ? '#fff7e2' : f.color);
    pb.px(b.x, b.y + 2, '#e8a95c');
    pb.px(b.x, b.y + 3, '#8a5a3a');
    // a couple of extra dither glints close to bright bulbs
    if (twinkle > 0.86) {
      pb.px(b.x - 2, b.y + 1, f.color, 0.7);
      pb.px(b.x + 2, b.y, f.color, 0.55);
    }
  }

  // ---- Desk lamp ----
  const lamp = theme.lamp;
  if (lamp.on) {
    const flicker = theme.anim.lampFlicker ? 0.93 + 0.07 * Math.sin(phase * 3 + 0.4) * Math.sin(phase * 5 + 1.1) : 1;
    const k = lamp.intensity * flicker;
    // wall halo behind/around the shade
    pb.glow(75, 122, 58, 46, lamp.glow, 0.5 * k, 'screen');
    // bright area right under the shade
    pb.glow(75, 139, 24, 12, '#fff0c4', 0.42 * k, 'screen');
    // desk pool of light
    pb.glow(79, 163, 66, 20, lamp.glow, 0.55 * k, 'screen');
    // hot core near the bulb
    pb.glow(75, 138, 9, 5, '#fff6dd', 0.5 * k, 'screen');
    // light catching shelf / plushies
    pb.glow(96, 100, 34, 15, lamp.glow, 0.22 * k, 'screen');
  }
}

/** Cool or warm light spilling in from the window. */
export function drawWindowSpill(pb, frame, frameCount, theme) {
  const phase = (frame / frameCount) * Math.PI * 2;
  const warm = theme.id <= 1;
  const color = warm ? theme.city.glow : '#7fa8ff';
  const strength = warm ? (theme.id === 0 ? 0.2 : 0.15) : (theme.id === 2 ? 0.17 : 0.24);
  // Spill on the wall to the left of the window (fades smoothly toward the room)
  for (let x = 224; x < 290; x += 1) {
    const t = (x - 224) / 66;
    const horiz = t * t * (3 - 2 * t);
    for (let y = 14; y < 140; y += 1) {
      const vSpan = y < 76 ? (y - 14) / 62 : (140 - y) / 64;
      const vert = Math.max(0, Math.min(1, vSpan));
      const fall = horiz * vert;
      const v = fall * strength * 1.15;
      if (v > 0.01) pb.light(x, y, color, v * (0.85 + 0.15 * Math.sin(phase * 2 + y * 0.1)));
    }
  }
  // Soft pool on the far right of the desk
  for (let x = 288; x < 360; x += 1) {
    for (let y = 143; y < 200; y += 1) {
      const fall = (1 - Math.abs(x - 330) / 42) * (1 - (y - 143) / 70);
      const v = Math.max(0, fall) * strength * 0.8;
      if (v > 0.012) pb.light(x, y, color, v);
    }
  }
  // glass reflection sheen on the frame
  pb.light(307, 24, '#cfe2ff', 0.05);
}

/** Laptop screen spill + keyboard/mouse LEDs. */
export function drawTechGlow(pb, frame, frameCount, theme) {
  const phase = (frame / frameCount) * Math.PI * 2;
  const s = theme.screen;
  const k = theme.keyboard.led;
  // Keyboard underglow
  if (k > 0.04) {
    const breathe = 0.82 + 0.18 * Math.sin(phase * 2 + 0.5);
    const led = theme.keyboard.ledColor;
    // thin lit strip along the front lip
    pb.line(KEYBOARD.bl[0] - 1, KEYBOARD.bl[1] + 2, KEYBOARD.br[0] + 1, KEYBOARD.br[1] + 2, led, 1, 0.35 + 0.5 * k);
    // glow under and around the keyboard
    pb.glow(151, 174, 44, 9, led, 0.3 * k * breathe, 'screen');
    pb.glow(151, 161, 34, 12, led, 0.16 * k * breathe, 'screen');
    // faint key shine
    for (let i = 0; i < 5; i += 1) {
      const x = 128 + i * 10;
      if (bayer(x, frame) > 0.45) pb.light(x, 155 - Math.floor(i * 0.6), '#ffffff', 0.14 * k * breathe);
    }
    // backlight dots between key rows
    for (let r = 0; r < 4; r += 1) {
      const ly = 157 + r * 5;
      for (let x = 122 + r * 2; x < 184 - r; x += 7) {
        pb.px(x, ly, led, 0.18 + 0.25 * k);
      }
    }
  }
  // Mouse LED
  const mk = theme.mouse.led;
  if (mk > 0.04) {
    const breathe = 0.78 + 0.22 * Math.sin(phase * 2 + 1.4);
    pb.glow(MOUSE.cx, MOUSE.cy + 5, 12, 7, theme.mouse.ledColor, 0.34 * mk * breathe, 'screen');
    pb.rect(MOUSE.cx - 2, MOUSE.cy + 4, 4, 1, theme.mouse.ledColor, 0.55 + 0.4 * mk * breathe);
    pb.px(MOUSE.cx, MOUSE.cy + 6, theme.mouse.ledColor, 0.7 * mk);
  }
  // Screen halo
  if (s.glowStrength > 0) {
    const flicker = 0.94 + 0.06 * Math.sin(phase * 3 + 0.7);
    const g = s.glowStrength * flicker;
    pb.glow(130, 131, 44, 28, s.glow, 0.26 * g, 'screen');
    // blue spill on desk in front of laptop
    pb.glow(138, 155, 44, 13, s.glow, 0.26 * g, 'screen');
    // cool spill on lamp side and plushies shelf
    pb.glow(104, 104, 26, 16, s.glow, 0.14 * g, 'screen');
    // breathing blue glow around hands/keyboard area (stronger in Deep)
    if (theme.id === 3) {
      pb.glow(148, 160, 38, 14, s.glow, 0.22 * g, 'screen');
    }
  }
}

/** Warm dust motes drifting in the light cones (Focus / Deep). */
export function drawDust(pb, frame, frameCount, theme) {
  const amount = theme.anim.dust;
  if (amount <= 0) return;
  const phase = frame / frameCount;
  const count = Math.round(14 * amount);
  for (let i = 0; i < count; i += 1) {
    // loop over 1..2 integer cycles so the seam is invisible
    const cycles = i % 2 === 0 ? 1 : 2;
    const t = wrap(phase * cycles + hash01(i, 301), 1);
    const spread = 24 + hash01(i, 303) * 26;
    const baseX = i % 3 === 0 ? 132 : 80;
    const baseY = i % 3 === 0 ? 148 : 152;
    const x = Math.round(baseX + Math.sin(t * Math.PI * 2 + hash01(i, 307) * 6.28) * spread * 0.7 + (hash01(i, 309) - 0.5) * 30);
    const y = Math.round(baseY - t * (34 + hash01(i, 311) * 26));
    const fade = Math.sin(t * Math.PI);
    const color = i % 3 === 0 ? theme.screen.glow : theme.lamp.glow;
    const alpha = Math.max(0, fade) * (0.35 + hash01(i, 313) * 0.45) * amount;
    if (alpha > 0.05) {
      pb.light(x, y, color, alpha);
      if (hash01(i, 317) > 0.75) pb.light(x + 1, y, color, alpha * 0.5);
    }
  }
}

/** Soft steam rising from the mug; follows theme.anim.steam. */
export function drawSteam(pb, frame, frameCount, theme, origin = { x: 168, y: 138 }) {
  const amount = theme.anim.steam;
  if (amount <= 0) return;
  const steam = ['#fff6e8', '#e8dcec', '#c8d8f2'];
  // Half a loop per wisp: `frame + offset` is consecutive across the seam.
  const period = Math.max(12, Math.round(frameCount / 2));
  const phase = frame / frameCount;
  for (let w = 0; w < 3; w += 1) {
    const offset = Math.floor((w * period) / 3);
    const t0 = wrap(frame + offset, period) / period;
    const height = 15 + w * 3 + t0 * 12;
    const drift = Math.sin(phase * Math.PI * 2 * 2 + w * 2.1 + t0 * 5) * (1.8 + t0 * 2.2);
    for (let s = 0; s < height; s += 1) {
      const u = s / height;
      const fade = Math.sin(u * Math.PI) * (1 - t0 * 0.55);
      if (fade < 0.12) continue;
      const x = origin.x + (w - 1) * 2 + Math.sin(u * 6.5 + t0 * 6 + w * 1.7) * (1.4 + u * 2.2) + drift * u * 0.5;
      const y = origin.y - s;
      const threshold = bayer(Math.round(x), y);
      const alpha = fade * amount * 0.62;
      if (alpha > threshold) {
        pb.px(Math.round(x), y, steam[(s + w) % steam.length], Math.min(0.7, alpha * 0.9));
      }
    }
  }
}
