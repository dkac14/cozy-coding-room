import { SCREEN_QUAD, quadRow } from '../geometry.js';
import { hash01, wrap, mix } from '../canvas.js';
import { PAL } from '../palette.js';

const INNER = SCREEN_QUAD.inner;
const PITCH = 5;
const LINE_H = 2;

/**
 * Converts a pixel-per-frame scroll speed into a whole number of pixels per
 * loop, rounded to `unit` px. The last frame then flows into the first with
 * the exact same motion as any other frame, for any GIF_FRAMES value.
 */
function loopTravelPx(scroll, frameCount, unit = PITCH) {
  return Math.max(1, Math.round((frameCount * scroll) / unit)) * unit;
}

/** Cursor blink with a whole number of on/off cycles per loop. */
function cursorOn(frame, frameCount) {
  const cycles = Math.max(1, Math.round(frameCount / 10));
  return wrap((frame * cycles) / frameCount, 1) < 0.5;
}

const CODE_COLORS = ['#c4a7ff', '#7dd3fc', '#8fe3b0', '#ffc56e', '#c9d4e8', '#f29bb5'];

function rowBounds(y) {
  return quadRow(INNER, y);
}

/** Deterministic syntax "line" at a virtual line index. */
function lineSpec(index, mode) {
  const indent = Math.floor(hash01(index, 201) * 3);
  const kind = hash01(index, 203);
  const tokens = [];
  if (mode === 'deep' && kind > 0.9) {
    tokens.push([3 + Math.floor(hash01(index, 205) * 3), '#5f6f8f']);
  } else {
    const count = 2 + Math.floor(hash01(index, 207) * 3);
    for (let t = 0; t < count; t += 1) {
      const len = 2 + Math.floor(hash01(index * 7 + t, 211) * 8);
      const color = CODE_COLORS[Math.floor(hash01(index * 11 + t, 213) * CODE_COLORS.length) % CODE_COLORS.length];
      tokens.push([len, color]);
    }
  }
  return { indent, tokens };
}

function drawCode(pb, frame, theme, { top, bottom, leftPad, rightPad, mode, brightness, travelPx, frameCount, activeLineOffset = 3 }) {
  const pitch = PITCH;
  const pos = (frame * travelPx) / frameCount;
  const offset = wrap(pos, pitch);
  const firstLine = Math.floor(pos / pitch);
  const visibleLines = Math.ceil((bottom - top) / pitch) + 2;
  const dim = (color) => (brightness >= 1 ? color : mix(theme.screen.bg, color, 0.45 + brightness * 0.55));

  for (let i = 0; i < visibleLines; i += 1) {
    const lineIndex = firstLine + i;
    const ly = Math.round(top + i * pitch - offset);
    if (ly < top - 2 || ly > bottom) continue;
    const spec = lineSpec(lineIndex, mode);
    for (let dy = 0; dy < LINE_H; dy += 1) {
      const y = ly + dy;
      if (y < top || y > bottom) continue;
      const bounds = rowBounds(y);
      if (!bounds) continue;
      let cx = bounds[0] + leftPad + spec.indent * 3;
      for (const [len, color] of spec.tokens) {
        const c = dim(color);
        for (let k = 0; k < len; k += 1) {
          const x = cx + k;
          if (x > bounds[1] - rightPad) break;
          if (dy === 1 && (k + lineIndex) % 5 === 0) continue; // broken glyph stems
          pb.px(x, y, c, 0.92);
        }
        cx += len + 2;
        if (cx > bounds[1] - rightPad) break;
      }
    }
  }

  // Cursor at the active line
  const activeIdx = firstLine + activeLineOffset;
  const activeSpec = lineSpec(activeIdx, mode);
  const activeY = Math.round(top + activeLineOffset * pitch - offset);
  const on = cursorOn(frame, frameCount);
  if (on && activeY >= top && activeY <= bottom - 2) {
    const bounds = rowBounds(activeY);
    if (bounds) {
      let len = 0;
      for (const [l] of activeSpec.tokens) len += l + 2;
      const cx = bounds[0] + leftPad + activeSpec.indent * 3 + Math.min(len, bounds[1] - bounds[0] - leftPad - rightPad - 4);
      for (let dy = 0; dy < 4; dy += 1) {
        const bb = rowBounds(activeY + dy);
        if (!bb) continue;
        pb.px(cx, activeY + dy, '#f6fbff');
        pb.px(cx + 1, activeY + dy, '#bfe3ff');
      }
    }
  }
}

function drawGutter(pb, y0, y1, x0, brightness, color = '#3a4560') {
  for (let y = y0; y <= y1; y += 1) {
    const b = rowBounds(y);
    if (!b) continue;
    const gx = b[0] + x0;
    pb.px(gx, y, color, 0.4 + brightness * 0.3);
  }
}

/** Paints the laptop display content for a frame. */
export function drawScreen(pb, frame, frameCount, theme) {
  const s = theme.screen;
  const top = 118;
  const bottom = 143;
  // Background gradient + subtle scanlines
  for (let y = top; y <= bottom; y += 1) {
    const b = rowBounds(y);
    if (!b) continue;
    const base = mix(s.bg, '#1b2b4a', ((y - top) / (bottom - top)) * 0.35 * (s.mode === 'off' ? 0.2 : 0.8));
    for (let x = b[0]; x <= b[1]; x += 1) {
      let c = base;
      if ((y - top) % 2 === 1 && s.mode !== 'off') c = mix(base, '#050a14', 0.18);
      pb.px(x, y, c);
    }
  }

  if (s.mode === 'off') {
    // Sleeping screen: dim reflection of the window + a faint standby shimmer
    for (let y = top; y <= bottom; y += 1) {
      const b = rowBounds(y);
      if (!b) continue;
      for (let x = b[0]; x <= b[1]; x += 1) {
        const streak = Math.sin((x - b[0]) * 0.42 + (y - top) * 0.35);
        const wave = Math.sin((frame / frameCount) * Math.PI * 2 + (x + y) * 0.15) * 0.02;
        if (streak > 0.86) pb.px(x, y, '#9fb4d8', 0.14 + wave);
        else if (streak < -0.92) pb.px(x, y, '#ffcf9a', 0.1 + wave);
      }
    }
    // Tiny standby LED pulse near the hinge
    const pulse = 0.35 + 0.35 * Math.sin((frame / frameCount) * Math.PI * 2);
    pb.px(130, 147, '#ffd27a', pulse);
    pb.px(130, 146, '#ffd27a', pulse * 0.5);
    return;
  }

  const brightness = s.brightness;
  const codeOpts = {
    brightness,
    travelPx: loopTravelPx(theme.anim.scroll, frameCount),
    frameCount,
  };

  if (s.mode === 'editor') {
    // Top tab strip
    for (let y = top; y <= top + 3; y += 1) {
      const b = rowBounds(y);
      if (!b) continue;
      pb.rect(b[0], y, b[1] - b[0] + 1, 1, '#0b1220');
    }
    const tb = rowBounds(top + 1);
    pb.rect(tb[0] + 2, top + 1, 10, 2, '#6552a8');
    pb.rect(tb[0] + 14, top + 1, 8, 2, '#3a4a6b');
    pb.rect(tb[0] + 24, top + 1, 7, 2, '#3a4a6b');
    drawGutter(pb, top + 5, bottom - 1, 2, brightness, '#4a5a7a');
    drawCode(pb, frame, theme, { top: top + 5, bottom: bottom - 2, leftPad: 7, rightPad: 3, mode: s.mode, ...codeOpts });
    // Status bar
    for (let y = bottom - 1; y <= bottom; y += 1) {
      const b = rowBounds(y);
      if (!b) continue;
      pb.rect(b[0], y, b[1] - b[0] + 1, 1, '#2b3a63');
    }
    const sb = rowBounds(bottom);
    pb.rect(sb[0] + 3, bottom, 9, 1, '#9fb4e8');
    pb.rect(sb[1] - 10, bottom, 6, 1, '#7dd3fc');
    return;
  }

  if (s.mode === 'focus') {
    // Slim sidebar + title bar
    const sidebarW = 8;
    for (let y = top; y <= bottom; y += 1) {
      const b = rowBounds(y);
      if (!b) continue;
      pb.rect(b[0], y, sidebarW, 1, '#0a111f');
    }
    for (let y = top + 3; y < bottom - 2; y += 3) {
      const b = rowBounds(y);
      const indent = hash01(y, 221) > 0.7 ? 2 : 0;
      pb.rect(b[0] + 1 + indent, y, 2 + (hash01(y, 223) > 0.5 ? 2 : 0), 1, dimColor('#8aa0c9', brightness, s.bg));
    }
    // Active file pill
    const pillY = top + 6 + wrap(Math.round(Math.sin((frame / frameCount) * Math.PI * 2) * 1), 1);
    const pbRow = rowBounds(pillY);
    pb.rect(pbRow[0], pillY - 1, sidebarW, 3, '#3a2f6b');
    pb.rect(pbRow[0] + 1, pillY, 5, 1, '#c4a7ff');
    // Breadcrumb row
    const crumb = rowBounds(top + 1);
    pb.rect(crumb[0] + sidebarW + 2, top + 1, 12, 1, '#7dd3fc', 0.85);
    pb.rect(crumb[0] + sidebarW + 16, top + 1, 5, 1, '#5c6f96');
    drawGutter(pb, top + 4, bottom - 2, sidebarW + 2, brightness, '#44557c');
    drawCode(pb, frame, theme, { top: top + 4, bottom: bottom - 2, leftPad: sidebarW + 7, rightPad: 3, mode: s.mode, ...codeOpts, activeLineOffset: 2 });
    // Selection band that breathes subtly
    const selY = top + 10;
    const selB = rowBounds(selY);
    if (selB) {
      const pulse = 0.12 + 0.05 * Math.sin((frame / frameCount) * Math.PI * 2 * 2);
      for (let dy = 0; dy < 5; dy += 1) {
        const bb = rowBounds(selY + dy);
        if (bb) pb.rect(bb[0] + sidebarW + 8, selY + dy, Math.min(15, bb[1] - bb[0] - sidebarW - 10), 1, '#7dd3fc', pulse);
      }
    }
    // Status strip
    for (let y = bottom - 1; y <= bottom; y += 1) {
      const b = rowBounds(y);
      if (!b) continue;
      pb.rect(b[0], y, b[1] - b[0] + 1, 1, '#23325a');
    }
    const sb = rowBounds(bottom);
    pb.rect(sb[0] + 3, bottom, 10, 1, '#ffc56e');
    pb.rect(sb[1] - 12, bottom, 8, 1, '#8fe3b0');
    return;
  }

  // Deep mode: code + live terminal + minimap
  const terminalTop = bottom - 9;
  const sideW = 8;
  for (let y = top; y <= bottom; y += 1) {
    const b = rowBounds(y);
    if (!b) continue;
    pb.rect(b[0], y, sideW - 2, 1, '#08101f');
  }
  // Tiny sidebar markers
  for (let y = top + 2; y < terminalTop - 1; y += 3) {
    const b = rowBounds(y);
    const indent = hash01(y, 231) > 0.65 ? 2 : 0;
    pb.rect(b[0] + 1 + indent, y, 2 + (hash01(y, 233) > 0.4 ? 2 : 0), 1, dimColor(hash01(y, 235) > 0.5 ? '#7dd3fc' : '#c4a7ff', brightness, s.bg));
  }
  drawGutter(pb, top + 2, terminalTop - 2, sideW + 2, brightness, '#3d4d72');
  drawCode(pb, frame, theme, { top: top + 2, bottom: terminalTop - 2, leftPad: sideW + 7, rightPad: 8, mode: s.mode, ...codeOpts, activeLineOffset: 2 });

  // Minimap on the right edge
  for (let y = top + 2; y < terminalTop - 1; y += 1) {
    const b = rowBounds(y);
    if (!b) continue;
    const roll = hash01(y, 241 + Math.floor(y / 3));
    if (roll > 0.42) {
      const len = 1 + Math.floor(hash01(y, 243) * 3);
      const color = roll > 0.85 ? '#c4a7ff' : roll > 0.65 ? '#7dd3fc' : '#5e7ba8';
      pb.rect(b[1] - 6, y, Math.min(len, 4), 1, color, 0.65);
    }
  }
  // Thin glowing divider
  for (let y = terminalTop - 1; y <= terminalTop; y += 1) {
    const b = rowBounds(y);
    if (b) pb.rect(b[0], y, b[1] - b[0] + 1, 1, '#3f6fc4');
  }

  // Terminal panel
  for (let y = terminalTop; y <= bottom; y += 1) {
    const b = rowBounds(y);
    if (!b) continue;
    pb.rect(b[0], y, b[1] - b[0] + 1, 1, '#050d1b');
  }
  // 3 terminal lines * 4 px per row = 12 px pattern; a whole number of patterns per loop
  // keeps both the row offset and the prompt rotation seamless.
  const termTravel = loopTravelPx(0.4, frameCount, 12);
  const termPos = (frame * termTravel) / frameCount;
  const termOffset = wrap(termPos, 4);
  const termBase = Math.floor(termPos / 4);
  const termLines = [
    ['$ ', '#8fe3b0', 13, '#c9d4e8'],
    ['> ', '#7dd3fc', 17, '#8fe3b0'],
    ['$ ', '#8fe3b0', 9, '#ffc56e'],
  ];
  for (let j = 0; j < 4; j += 1) {
    const ly = Math.round(terminalTop + 2 + j * 4 - termOffset);
    if (ly < terminalTop + 1 || ly > bottom - 1) continue;
    const b = rowBounds(ly);
    if (!b) continue;
    const spec = termLines[(j + termBase) % termLines.length];
    const x0 = b[0] + 3;
    for (let k = 0; k < spec[0].length; k += 1) pb.px(x0 + k, ly, spec[1]);
    for (let k = 0; k < Math.min(spec[2], b[1] - x0 - 6); k += 1) {
      if ((k + j) % 6 !== 5) pb.px(x0 + 3 + k, ly, k < 4 ? spec[3] : '#9db4d8', 0.85);
    }
    // Terminal cursor at the end of the last visible line
    if (j === 2 || (j === 3 && ly === bottom - 2)) {
      const cx = x0 + 3 + spec[2] + 1;
      if (cursorOn(frame, frameCount) && cx < b[1] - 2) {
        pb.rect(cx, ly - 2, 2, 3, '#d9f3ff');
      }
    }
  }
  // scanline finish
  for (let y = top; y <= bottom; y += 2) {
    const b = rowBounds(y);
    if (b) pb.rect(b[0], y, b[1] - b[0] + 1, 1, '#000000', 0.08);
  }
}

function dimColor(color, brightness, bg) {
  return brightness >= 1 ? color : mix(bg, color, 0.45 + brightness * 0.55);
}

/** Soft blue spill on the bezel and desk, drawn in the lighting pass. */
export function screenGlow(pb, frame, frameCount, theme) {
  const s = theme.screen;
  if (s.glowStrength <= 0) return;
  const flicker = 0.92 + 0.08 * Math.sin((frame / frameCount) * Math.PI * 2 * 3);
  const g = s.glowStrength * flicker;
  // Halo in front of the screen
  pb.glow(132, 132, 40, 28, s.glow, 0.32 * g, 'screen');
  // Spill on the desk below
  for (let y = 148; y < 182; y += 1) {
    const a = ((182 - y) / 34) ** 1.6 * 0.2 * g;
    for (let x = 92; x < 196; x += 1) {
      const dx = (x - 132) / 52;
      const v = a * Math.max(0, 1 - dx * dx) * (0.5 + 0.5 * (((x & 3) + ((y & 3) << 2) + 0.5) / 16));
      if (v > 0.012) pb.light(x, y, s.glow, v);
    }
  }
}

export { PAL };
