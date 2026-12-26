import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs/promises';
import path from 'node:path';

/** Nearest-neighbour upscale of a PixelBuffer by an integer factor. */
export function scaleNearest(pb, factor) {
  if (factor === 1) return pb;
  const out = new Uint8ClampedArray(pb.width * factor * pb.height * factor * 4);
  const W = pb.width * factor;
  for (let y = 0; y < pb.height; y += 1) {
    for (let x = 0; x < pb.width; x += 1) {
      const si = (y * pb.width + x) * 4;
      const r = pb.data[si];
      const g = pb.data[si + 1];
      const b = pb.data[si + 2];
      const a = pb.data[si + 3];
      for (let dy = 0; dy < factor; dy += 1) {
        let di = ((y * factor + dy) * W + x * factor) * 4;
        for (let dx = 0; dx < factor; dx += 1) {
          out[di] = r;
          out[di + 1] = g;
          out[di + 2] = b;
          out[di + 3] = a;
          di += 4;
        }
      }
    }
  }
  return { width: pb.width * factor, height: pb.height * factor, data: out };
}

/** Encodes raw RGBA pixels as a PNG using @napi-rs/canvas. */
export function encodePng({ width, height, data }) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  image.data.set(data);
  ctx.putImageData(image, 0, 0);
  return canvas.toBuffer('image/png');
}

export async function writePng(filePath, image, factor = 1) {
  const scaled = scaleNearest(image, factor);
  const png = encodePng(scaled);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, png);
  return png.length;
}

/** Contact sheet: images arranged in a grid (cols), integer-scaled. */
export function contactSheet(images, { cols = 2, factor = 2, gap = 8, bg = '#0b0a12', labels = [] } = {}) {
  if (!images.length) throw new Error('contactSheet necesita al menos una imagen.');
  const cellW = images[0].width * factor;
  const cellH = images[0].height * factor;
  const rows = Math.ceil(images.length / cols);
  const W = cols * cellW + (cols + 1) * gap;
  const H = rows * cellH + (rows + 1) * gap;
  const out = new Uint8ClampedArray(W * H * 4);
  const bgRgb = [parseInt(bg.slice(1, 3), 16), parseInt(bg.slice(3, 5), 16), parseInt(bg.slice(5, 7), 16)];
  for (let i = 0; i < W * H; i += 1) {
    out[i * 4] = bgRgb[0];
    out[i * 4 + 1] = bgRgb[1];
    out[i * 4 + 2] = bgRgb[2];
    out[i * 4 + 3] = 255;
  }
  images.forEach((img, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const ox = gap + col * (cellW + gap);
    const oy = gap + row * (cellH + gap);
    const scaled = scaleNearest(img, factor);
    for (let y = 0; y < scaled.height; y += 1) {
      for (let x = 0; x < scaled.width; x += 1) {
        const si = (y * scaled.width + x) * 4;
        const di = ((oy + y) * W + ox + x) * 4;
        out[di] = scaled.data[si];
        out[di + 1] = scaled.data[si + 1];
        out[di + 2] = scaled.data[si + 2];
        out[di + 3] = 255;
      }
    }
  });
  return { width: W, height: H, data: out, labels };
}
