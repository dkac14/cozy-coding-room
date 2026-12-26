import { WINDOW } from '../geometry.js';
import { hash01, wrap, mix } from '../canvas.js';

const V = WINDOW.view; // x 294, y 19, w 62, h 112 -> bottom 131

/** Expands 4 anchor colors into a smooth 16-step ramp for dithering. */
function buildRamp(sky) {
  const anchors = [sky.top, sky.mid, sky.low, sky.bottom];
  const steps = [];
  const sub = 5;
  for (let i = 0; i < anchors.length - 1; i += 1) {
    for (let k = 0; k < sub; k += 1) {
      steps.push(mix(anchors[i], anchors[i + 1], k / sub));
    }
  }
  steps.push(anchors[anchors.length - 1]);
  return steps;
}

function skyColor(t, ramp, x, y) {
  const pos = Math.min(0.9999, Math.max(0, t)) * (ramp.length - 1);
  const i = Math.floor(pos);
  const frac = pos - i;
  const threshold = (((x & 3) + ((y & 3) << 2) + 0.5) / 16);
  return frac > threshold ? ramp[i + 1] : ramp[i];
}

/** Sky, stars, moon, skyline, windows and car lights inside the window opening. */
export function drawWindowView(pb, frame, frameCount, theme) {
  const { sky, city } = theme;
  const ramp = buildRamp(sky);
  const phase = frame / frameCount;

  // Sky gradient with ordered dither across a smooth ramp
  for (let y = V.y; y < V.y + V.h; y += 1) {
    const t = (y - V.y) / (V.h - 1);
    for (let x = V.x; x < V.x + V.w; x += 1) {
      pb.px(x, y, skyColor(t, ramp, x, y));
    }
  }

  // Stars (twinkle with a periodic loop)
  for (let i = 0; i < sky.stars; i += 1) {
    const sx = V.x + 2 + Math.floor(hash01(i, 31) * (V.w - 4));
    const sy = V.y + 2 + Math.floor(hash01(i, 37) * 48);
    const twinkle = Math.sin((phase + hash01(i, 41)) * Math.PI * 2 * 3);
    if (twinkle < -0.55) continue;
    const bright = twinkle > 0.55 ? '#fff6d8' : twinkle > 0 ? '#c9d6ff' : '#8f9cd6';
    pb.px(sx, sy, bright);
    if (twinkle > 0.8) {
      pb.px(sx - 1, sy, bright, 0.45);
      pb.px(sx + 1, sy, bright, 0.45);
    }
  }

  // Moon (crescent)
  if (sky.moon) {
    const mx = 344;
    const my = 32;
    pb.circle(mx, my, 6, '#f4e6b8');
    pb.circle(mx, my, 5, '#fff3cf');
    pb.circle(mx + 3, my - 2, 5, sky.top);
    pb.circle(mx + 3, my - 2, 4, skyColor((my - 2 - V.y) / (V.h - 1), ramp, mx + 2, my - 2));
    pb.light(mx - 3, my + 1, '#fff1c4', 0.18);
  }

  // Distant haze near the skyline
  const horizonY = 100;
  for (let y = horizonY; y < 132; y += 1) {
    const a = ((y - horizonY) / 32) ** 1.5 * 0.22;
    for (let x = V.x; x < V.x + V.w; x += 1) {
      if (((x + y) & 1) === 0) pb.light(x, y, city.glow, a);
    }
  }

  // Far skyline silhouette
  let bx = V.x - 2;
  let bi = 0;
  while (bx < V.x + V.w) {
    const bw = 8 + Math.floor(hash01(bi, 51) * 7);
    const bh = 18 + Math.floor(hash01(bi, 57) * 22);
    const top = 132 - bh;
    pb.rect(bx, top, bw, bh, city.far);
    if (hash01(bi, 61) > 0.55) pb.rect(bx + 2, top - 3, 1, 3, city.far); // antenna
    if (hash01(bi, 63) > 0.6) pb.rect(bx + 3, top - 2, 2, 2, city.far);
    // A few sparse far windows
    for (let wy = top + 3; wy < 124; wy += 4) {
      for (let wx = bx + 2; wx < bx + bw - 1; wx += 3) {
        if (hash01(wx, wy * 131 + bi) > 0.82) pb.px(wx, wy, city.far === '#8f5c7c' ? '#c9988e' : '#4a5282');
      }
    }
    bx += bw + 1 + Math.floor(hash01(bi, 67) * 2);
    bi += 1;
  }

  // Near skyline with lit windows
  bx = V.x - 4;
  bi = 0;
  while (bx < V.x + V.w) {
    const bw = 10 + Math.floor(hash01(bi, 71) * 9);
    const bh = 30 + Math.floor(hash01(bi, 73) * 32);
    const top = 132 - bh;
    pb.rect(bx, top, bw, bh, city.near);
    // Roof details
    const roof = hash01(bi, 79);
    if (roof > 0.72) pb.rect(bx + 3, top - 4, 2, 4, city.near);
    else if (roof > 0.5) pb.rect(bx + 1, top - 2, bw - 3, 2, city.near);
    // Subtle building edge light
    pb.vline(bx, top, 131, city.far, 0.35);
    // Window grid
    const cols = Math.floor((bw - 4) / 3);
    const rows = Math.floor((bh - 5) / 4);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const wx = bx + 2 + c * 3;
        const wy = top + 3 + r * 4;
        const seed = bi * 131 + r * 17 + c * 7;
        const litRoll = hash01(seed, 83);
        let lit = litRoll < city.litRatio;
        // Some windows blink slowly; 1-2 whole cycles per loop keeps the seam invisible.
        if (lit && hash01(seed, 89) < 0.13) {
          const cycles = 1 + Math.floor(hash01(seed, 97) * 2);
          const offset = hash01(seed, 101);
          lit = wrap((frame * cycles) / frameCount + offset, 1) < 0.55;
        }
        if (lit) {
          const color = city.windowOn[Math.floor(hash01(seed, 103) * city.windowOn.length) % city.windowOn.length];
          pb.rect(wx, wy, 2, 2, color);
          if (color === '#8cc8ff' || color === '#d6ecff') pb.px(wx, wy, '#ffffff');
          else pb.px(wx + 1, wy + 1, '#fff0b8');
        } else if (litRoll < city.litRatio + 0.3) {
          pb.rect(wx, wy, 2, 1, city.windowOff);
        }
      }
    }
    bx += bw + Math.floor(hash01(bi, 107) * 3);
    bi += 1;
  }

  // Street + car lights along the base of the window
  pb.rect(V.x, 129, V.w, 3, city.near);
  // Each car crosses the window a whole number of times per loop, so the
  // headlights wrap from frame 59 to frame 0 exactly like at any other frame.
  for (let c = 0; c < city.cars; c += 1) {
    const dir = c % 2 === 0 ? 1 : -1;
    const span = V.w + 14;
    const laps = Math.max(1, Math.round((frameCount * (1.1 + c * 0.45)) / span));
    const raw = wrap((frame * laps * span) / frameCount + c * 23, span);
    const cx = dir > 0 ? V.x - 7 + raw : V.x + V.w + 7 - raw;
    const cy = 128 + (c % 2);
    if (cx > V.x - 3 && cx < V.x + V.w + 2) {
      pb.rect(Math.round(cx), cy, 2, 1, dir > 0 ? '#ffe9b0' : '#ff7a6e');
      pb.px(Math.round(cx) - dir, cy, '#ffd27a', 0.5);
      // tiny headlight trail
      pb.px(Math.round(cx) - dir * 3, cy, '#ffb36b', 0.22);
    }
  }
  // Faint glass reflection diagonal
  for (let i = 0; i < 30; i += 1) {
    const rx = V.x + 8 + i;
    const ry = V.y + 6 + Math.floor(i * 0.4);
    pb.px(rx, ry, '#ffffff', 0.045);
  }
  // Inner frame shadow
  for (let x = V.x; x < V.x + V.w; x += 1) {
    pb.px(x, V.y, '#0a0814', 0.55);
    pb.px(x, V.y + 1, '#0a0814', 0.25);
  }
  for (let y = V.y; y < V.y + V.h; y += 1) {
    pb.px(V.x, y, '#0a0814', 0.5);
    pb.px(V.x + V.w - 1, y, '#0a0814', 0.45);
  }
}

/** Mullions + a hint of glass glare, drawn after the window view. */
export function drawWindowMullions(pb, theme) {
  const f = theme.window;
  const { vx, vw, hy, hh } = WINDOW.mullion;
  const y0 = V.y;
  const y1 = V.y + V.h - 1;
  // Vertical bar
  pb.rect(vx, y0, vw, V.h, f.frame);
  pb.vline(vx, y0, y1, f.frameHi);
  pb.vline(vx + vw - 1, y0, y1, '#120f20');
  pb.vline(vx + vw - 2, y0, y1, theme.window.sill);
  // Horizontal bar
  pb.rect(V.x, hy, V.w, hh, f.frame);
  pb.hline(V.x, V.x + V.w - 1, hy, f.frameHi);
  pb.hline(V.x, V.x + V.w - 1, hy + hh - 1, '#120f20');
  pb.hline(V.x, V.x + V.w - 1, hy + hh - 2, theme.window.sill);
  // Shadow cast by bars into the glass
  pb.hline(V.x, V.x + V.w - 1, hy + hh, '#080612', 0.45);
  pb.vline(vx + vw, y0, y1, '#080612', 0.4);
  // Latch on the vertical bar
  pb.rect(vx - 1, 68, 6, 2, f.frameHi);
  pb.px(vx, 69, '#c8b8a8');
}

/** Animated curtains + rod. Drawn after the window view and before sill decor. */
export function drawCurtains(pb, frame, frameCount, theme) {
  const c = theme.window;
  const amp = theme.anim.curtainAmp;
  const phase = (frame / frameCount) * Math.PI * 2;
  const swayBottom = Math.round(Math.sin(phase * 2) * amp);
  const swayMid = Math.round(Math.sin(phase * 2 + 0.9) * amp * 0.55);

  // Left panel (280..297), wavy inner edge
  for (let y = 11; y <= 137; y += 1) {
    const t = (y - 11) / 126;
    const wave = Math.round(Math.sin(t * Math.PI * 2.2 + phase * 2) * amp * t * 1.1);
    const x0 = 279 + Math.round(t * 1.0) + Math.round(wave * 0.35);
    const x1 = 297 + wave + (t > 0.92 ? -1 : 0);
    for (let x = x0; x <= x1; x += 1) {
      const u = (x - 279) / Math.max(1, 297 - 279);
      let color = c.curtain;
      if (u < 0.16) color = c.curtainHi;
      else if (u > 0.72) color = c.curtainShade;
      else if (Math.abs(u - 0.48) < 0.09) color = c.curtainShade;
      else if (Math.abs(u - 0.3) < 0.05) color = c.curtainHi;
      pb.px(x, y, color);
    }
  }
  // Curtain hem shadow
  pb.hline(280 + swayBottom, 296 + swayMid, 137, c.curtainShade);
  pb.hline(281 + swayBottom, 294 + swayMid, 136, c.curtainHi, 0.35);

  // Right panel (351..360), mostly out of frame
  for (let y = 11; y <= 137; y += 1) {
    const t = (y - 11) / 126;
    const wave = Math.round(Math.sin(t * Math.PI * 1.8 + phase * 2 + 1.7) * amp * t * 1.2);
    const x0 = 352 + wave;
    for (let x = x0; x < 360; x += 1) {
      const u = (x - 351) / 9;
      let color = c.curtain;
      if (u < 0.18) color = c.curtainHi;
      else if (u > 0.66) color = c.curtainShade;
      pb.px(x, y, color);
    }
  }
  pb.hline(352 + swayMid, 359, 137, c.curtainShade);

  // Rod and finial
  pb.hline(279, 359, 9, c.frame);
  pb.hline(280, 359, 8, c.frameHi);
  pb.circle(278, 9, 2, c.frame);
  pb.px(277, 8, c.frameHi);
  pb.rect(279, 10, 2, 2, c.frame);
  pb.rect(356, 10, 3, 2, c.frame);
  // Curtain ring highlights
  for (const rx of [283, 288, 293, 353, 358]) pb.px(rx, 10, c.frameHi);
  // Contact shadow beneath curtain hem on the sill area
  for (let x = 281; x < 300; x += 1) pb.px(x, 138, '#000000', 0.3);
}
