import { PixelBuffer } from './canvas.js';
import { getTheme } from './themes.js';
import { buildStaticBase, drawSillDecor } from './layers/room.js';
import { drawWindowView, drawWindowMullions, drawCurtains } from './layers/window.js';
import { drawScreen } from './layers/laptop.js';
import { drawChair } from './layers/chair.js';
import { drawCharacter } from './layers/character.js';
import { drawFairyAndLamp, drawWindowSpill, drawTechGlow, drawDust, drawSteam } from './layers/lighting.js';

export const FRAME_WIDTH = 360;
export const FRAME_HEIGHT = 240;
/** Themes author their frame schedules (typing, blinks, head turns) on a 60-frame loop. */
const SCHEDULE_BASE_FRAMES = 60;

/** Maps a [start, end) frame range from the 60-frame timeline to `frameCount` frames. */
function scaleRange([start, end], frameCount, base = SCHEDULE_BASE_FRAMES) {
  if (frameCount === base) return [start, end];
  const s = Math.min(frameCount, Math.round((start * frameCount) / base));
  let e = Math.round((end * frameCount) / base);
  // Keep short events (blinks, quick turns) visible even on very short loops.
  if (s < frameCount) e = Math.min(frameCount, Math.max(s + 1, e));
  return [s, e];
}

function scaleAnim(anim, frameCount, base = SCHEDULE_BASE_FRAMES) {
  if (frameCount === base) return anim;
  return {
    ...anim,
    typing: anim.typing.map((range) => scaleRange(range, frameCount, base)),
    blink: anim.blink.map((range) => scaleRange(range, frameCount, base)),
    headTurn: Object.fromEntries(Object.entries(anim.headTurn).map(([key, range]) => [key, scaleRange(range, frameCount, base)])),
  };
}

/**
 * Composes one frame of the room for a given state. The static base is
 * rendered once per state and cloned per frame; only dynamic layers are redrawn.
 */
export class SceneRenderer {
  constructor(theme, { frameCount = 60 } = {}) {
    const baseTheme = typeof theme === 'number' ? getTheme(theme) : theme;
    this.frameCount = frameCount;
    this.theme = { ...baseTheme, anim: scaleAnim(baseTheme.anim, frameCount) };
    this.base = buildStaticBase(this.theme);
  }

  /** Returns a fresh PixelBuffer for the given frame index (0 <= frame < frameCount). */
  renderFrame(frame) {
    const theme = this.theme;
    const f = ((frame % this.frameCount) + this.frameCount) % this.frameCount;
    const N = this.frameCount;
    const pb = this.base.clone();

    // 1. Window contents + glass bars + animated curtains + sill plushies
    drawWindowView(pb, f, N, theme);
    drawWindowMullions(pb, theme);
    drawCurtains(pb, f, N, theme);
    drawSillDecor(pb);

    // 2. Laptop screen
    drawScreen(pb, f, N, theme);

    // 3. Character and foreground chair
    drawCharacter(pb, f, N, theme);
    drawChair(pb, theme);

    // 4. Steam and atmospheric lights
    drawSteam(pb, f, N, theme);
    drawWindowSpill(pb, f, N, theme);
    drawFairyAndLamp(pb, f, N, theme);
    drawTechGlow(pb, f, N, theme);
    drawDust(pb, f, N, theme);

    // 5. Global grade
    const tint = theme.screenTint;
    if (tint && tint.alpha > 0) pb.tint(tint.color, tint.alpha);
    pb.vignette('#07050f', theme.vignette);

    return pb;
  }

  /** Returns an array of RGBA Uint8ClampedArray buffers, one per frame. */
  renderAll() {
    const frames = [];
    for (let i = 0; i < this.frameCount; i += 1) {
      frames.push(this.renderFrame(i).data);
    }
    return frames;
  }
}

export function renderFrame(state, frame, frameCount = 60) {
  const renderer = new SceneRenderer(state, { frameCount });
  return renderer.renderFrame(frame);
}

export { PixelBuffer };
