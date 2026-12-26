import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { HEIGHT, PixelBuffer, WIDTH } from '../canvas.js';

const art = JSON.parse(readFileSync(new URL('../room-art.json', import.meta.url), 'utf8'));

function decodeStrips(encoded) {
  const bytes = inflateRawSync(Buffer.from(encoded, 'base64'));
  const strips = [];
  for (let i = 0; i < bytes.length;) {
    const x = bytes.readUInt16LE(i);
    const y = bytes.readUInt16LE(i + 2);
    const length = bytes.readUInt16LE(i + 4);
    const start = i + 6;
    const end = start + length * 3;
    strips.push({ x, y, colors: bytes.subarray(start, end) });
    i = end;
  }
  return strips;
}

const layers = Object.values(art).map(decodeStrips);

export function renderRoomArt() {
  const pb = new PixelBuffer(WIDTH, HEIGHT);
  for (const strips of layers) {
    for (const { x, y, colors } of strips) {
      let target = (y * WIDTH + x) * 4;
      for (let i = 0; i < colors.length; i += 3) {
        pb.data[target] = colors[i];
        pb.data[target + 1] = colors[i + 1];
        pb.data[target + 2] = colors[i + 2];
        pb.data[target + 3] = 255;
        target += 4;
      }
    }
  }
  return pb;
}
