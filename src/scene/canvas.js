export const WIDTH = 360;
export const HEIGHT = 240;

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

export const BAYER = BAYER4;

const colorCache = new Map();

/** Parses "#rrggbb" (or [r,g,b]) into an [r,g,b] tuple. */
export function rgb(color) {
  if (Array.isArray(color)) return color;
  let cached = colorCache.get(color);
  if (!cached) {
    const hex = color.replace('#', '');
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    cached = [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
    colorCache.set(color, cached);
  }
  return cached;
}

export function mix(a, b, t) {
  const A = rgb(a);
  const B = rgb(b);
  const f = Math.max(0, Math.min(1, t));
  return `#${[0, 1, 2]
    .map((i) => Math.round(A[i] + (B[i] - A[i]) * f).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function bayer(x, y) {
  return BAYER4[(x & 3) + ((y & 3) << 2)];
}

/** A tiny RGBA framebuffer with pixel-perfect primitives (no anti-aliasing). */
export class PixelBuffer {
  constructor(width = WIDTH, height = HEIGHT, data = null) {
    this.width = width;
    this.height = height;
    this.data = data ?? new Uint8ClampedArray(width * height * 4);
    this.clip = null;
  }

  /**
   * Restricts subsequent px/rect/light/shade writes to a rectangle until
   * clearClip() (or setClip() again). Used by sprites that paint organic
   * shapes into a fixed box (e.g., the framed photo).
   */
  setClip(x, y, w, h) {
    this.clip = {
      x0: Math.max(0, Math.round(x)),
      y0: Math.max(0, Math.round(y)),
      x1: Math.min(this.width, Math.round(x + w)),
      y1: Math.min(this.height, Math.round(y + h)),
    };
    return this;
  }

  clearClip() {
    this.clip = null;
    return this;
  }

  clipContains(x, y) {
    const c = this.clip;
    return !c || (x >= c.x0 && y >= c.y0 && x < c.x1 && y < c.y1);
  }

  clone() {
    return new PixelBuffer(this.width, this.height, new Uint8ClampedArray(this.data));
  }

  copyFrom(other) {
    this.data.set(other.data);
  }

  clear(color = '#000000', alpha = 255) {
    const [r, g, b] = rgb(color);
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = alpha;
    }
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  px(x, y, color, alpha = 1) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || !this.clipContains(x, y)) return;
    const [r, g, b] = rgb(color);
    const i = (y * this.width + x) * 4;
    if (alpha >= 1) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = 255;
      return;
    }
    if (alpha <= 0) return;
    const d = this.data;
    const inv = 1 - alpha;
    d[i] = r * alpha + d[i] * inv;
    d[i + 1] = g * alpha + d[i + 1] * inv;
    d[i + 2] = b * alpha + d[i + 2] * inv;
    d[i + 3] = 255;
  }

  /** Additive light (screen-like) blended pixel. */
  light(x, y, color, alpha = 1) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || alpha <= 0 || !this.clipContains(x, y)) return;
    const [lr, lg, lb] = rgb(color);
    const idx = (y * this.width + x) * 4;
    const d = this.data;
    const a = Math.min(1, alpha);
    d[idx] = d[idx] + (lr - (d[idx] * lr) / 255) * a;
    d[idx + 1] = d[idx + 1] + (lg - (d[idx + 1] * lg) / 255) * a;
    d[idx + 2] = d[idx + 2] + (lb - (d[idx + 2] * lb) / 255) * a;
    d[idx + 3] = 255;
  }

  /** Multiplicative darkening. */
  shade(x, y, color, alpha = 1) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || alpha <= 0 || !this.clipContains(x, y)) return;
    const [sr, sg, sb] = rgb(color);
    const idx = (y * this.width + x) * 4;
    const d = this.data;
    const a = Math.min(1, alpha);
    d[idx] = d[idx] * (1 - a + (a * sr) / 255);
    d[idx + 1] = d[idx + 1] * (1 - a + (a * sg) / 255);
    d[idx + 2] = d[idx + 2] * (1 - a + (a * sb) / 255);
    d[idx + 3] = 255;
  }

  rect(x, y, w, h, color, alpha = 1) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    const c = this.clip;
    const x0 = Math.max(0, x, c ? c.x0 : 0);
    const y0 = Math.max(0, y, c ? c.y0 : 0);
    const x1 = Math.min(this.width, x + w, c ? c.x1 : this.width);
    const y1 = Math.min(this.height, y + h, c ? c.y1 : this.height);
    if (x1 <= x0 || y1 <= y0) return;
    const [r, g, b] = rgb(color);
    const d = this.data;
    if (alpha >= 1) {
      for (let yy = y0; yy < y1; yy += 1) {
        let i = (yy * this.width + x0) * 4;
        for (let xx = x0; xx < x1; xx += 1) {
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
          d[i + 3] = 255;
          i += 4;
        }
      }
      return;
    }
    if (alpha <= 0) return;
    const inv = 1 - alpha;
    for (let yy = y0; yy < y1; yy += 1) {
      for (let xx = x0; xx < x1; xx += 1) {
        const i = (yy * this.width + xx) * 4;
        d[i] = r * alpha + d[i] * inv;
        d[i + 1] = g * alpha + d[i + 1] * inv;
        d[i + 2] = b * alpha + d[i + 2] * inv;
        d[i + 3] = 255;
      }
    }
  }

  frame(x, y, w, h, color) {
    this.rect(x, y, w, 1, color);
    this.rect(x, y + h - 1, w, 1, color);
    this.rect(x, y, 1, h, color);
    this.rect(x + w - 1, y, 1, h, color);
  }

  hline(x0, x1, y, color, alpha = 1) {
    if (x1 < x0) [x0, x1] = [x1, x0];
    this.rect(x0, y, x1 - x0 + 1, 1, color, alpha);
  }

  vline(x, y0, y1, color, alpha = 1) {
    if (y1 < y0) [y0, y1] = [y1, y0];
    this.rect(x, y0, 1, y1 - y0 + 1, color, alpha);
  }

  ellipse(cx, cy, rx, ry, color, alpha = 1) {
    if (rx <= 0 || ry <= 0) return;
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y += 1) {
      const dy = (y - cy) / ry;
      const inside = 1 - dy * dy;
      if (inside < 0) continue;
      const span = Math.sqrt(inside) * rx;
      const xa = Math.round(cx - span);
      const xb = Math.round(cx + span);
      this.rect(xa, y, xb - xa + 1, 1, color, alpha);
    }
  }

  circle(cx, cy, r, color, alpha = 1) {
    this.ellipse(cx, cy, r, r, color, alpha);
  }

  ellipseFrame(cx, cy, rx, ry, color, alpha = 1) {
    const steps = Math.max(12, Math.round((rx + ry) * 3));
    for (let i = 0; i < steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      this.px(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), color, alpha);
    }
  }

  line(x0, y0, x1, y1, color, thickness = 1, alpha = 1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    const t0 = -Math.floor((thickness - 1) / 2);
    for (;;) {
      if (thickness <= 1) this.px(x0, y0, color, alpha);
      else if (dx >= dy) this.rect(x0, y0 + t0, 1, thickness, color, alpha);
      else this.rect(x0 + t0, y0, thickness, 1, color, alpha);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** Scanline-filled polygon. Points: [[x,y], ...] */
  poly(points, color, alpha = 1) {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(this.height - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y += 1) {
      const xs = [];
      for (let i = 0; i < points.length; i += 1) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if (y1 === y2) continue;
        if (y >= Math.min(y1, y2) && y < Math.max(y1, y2)) {
          xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const xa = Math.round(xs[i]);
        const xb = Math.round(xs[i + 1]) - 1;
        if (xb >= xa) this.rect(xa, y, xb - xa + 1, 1, color, alpha);
      }
    }
  }

  /** Vertical dithered gradient between color stops: stops = [[y, color], ...] sorted by y. */
  gradient(x, y, w, h, stops) {
    for (let yy = 0; yy < h; yy += 1) {
      const at = y + yy;
      const t = yy / Math.max(1, h - 1);
      for (let xx = 0; xx < w; xx += 1) {
        const gx = x + xx;
        if (gx < 0 || gx >= this.width || at < 0 || at >= this.height) continue;
        const pos = t * (stops.length - 1);
        const idx = Math.min(stops.length - 2, Math.floor(pos));
        const frac = pos - idx;
        const pick = frac > bayer(gx, at) ? stops[idx + 1][1] : stops[idx][1];
        this.px(gx, at, pick);
      }
    }
  }

  /** Dithered radial light. mode: 'screen' | 'alpha' */
  glow(cx, cy, rx, ry, color, strength = 0.6, mode = 'screen') {
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        const value = (1 - d2) ** 2 * strength;
        const threshold = bayer(x, y);
        if (value < threshold * 0.75) continue;
        const alpha = Math.min(0.85, value * 1.35);
        if (mode === 'alpha') this.px(x, y, color, alpha);
        else this.light(x, y, color, alpha);
      }
    }
  }

  /** Full-buffer blend helpers. */
  tint(color, alpha = 0.15) {
    const [r, g, b] = rgb(color);
    const d = this.data;
    const inv = 1 - alpha;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = r * alpha + d[i] * inv;
      d[i + 1] = g * alpha + d[i + 1] * inv;
      d[i + 2] = b * alpha + d[i + 2] * inv;
    }
  }

  screenTint(color, alpha = 0.08) {
    const [r, g, b] = rgb(color);
    const d = this.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i] + (r - (d[i] * r) / 255) * alpha;
      d[i + 1] = d[i + 1] + (g - (d[i + 1] * g) / 255) * alpha;
      d[i + 2] = d[i + 2] + (b - (d[i + 2] * b) / 255) * alpha;
    }
  }

  /** Darkens corners with a dithered vignette for a cinematic feel. */
  vignette(color = '#08060f', strength = 0.45) {
    const cx = this.width / 2;
    const cy = this.height / 2;
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        const dx = (x - cx) / (this.width * 0.62);
        const dy = (y - cy) / (this.height * 0.62);
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 0.55) continue;
        const v = Math.min(1, (d - 0.55) / 0.6) ** 1.4 * strength;
        const a = Math.floor(v * 8 + bayer(x, y)) / 8;
        if (a > 0) this.shade(x, y, color, a);
      }
    }
  }
}

/** Deterministic hash in [0,1). */
export function hash01(x, y = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Tiny seeded PRNG (mulberry32). */
export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Frame schedule helpers. All inputs are frame indices within one loop. */
export function inFrames(frame, [start, end]) {
  if (start <= end) return frame >= start && frame < end;
  // Wraps around the loop seam.
  return frame >= start || frame < end;
}

export function anyFrame(frame, ranges = []) {
  return ranges.some((range) => inFrames(frame, range));
}

export function wrap(value, mod) {
  return ((value % mod) + mod) % mod;
}
