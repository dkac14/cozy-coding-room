import gifenc from 'gifenc';
import { buildPalette } from './quantize.js';

const { GIFEncoder, applyPalette } = gifenc;

/** True when two RGBA buffers differ in at least one visible pixel. */
function pixelsDiffer(a, b) {
  if (a === b) return false;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) return true;
  }
  return false;
}

function pixelDiffersAt(a, b, offset) {
  return a[offset] !== b[offset] || a[offset + 1] !== b[offset + 1] || a[offset + 2] !== b[offset + 2];
}

/**
 * Encodes RGBA frames (internal width x height) into an animated GIF scaled by
 * an integer factor with nearest-neighbour pixels. Unchanged pixels become
 * transparent (delta frames) to keep the file small.
 */
export function encodeGif(frames, { width, height, scale = 3, fps = 10, palette: providedPalette = null } = {}) {
  if (!frames.length) throw new Error('No hay fotogramas para codificar.');
  const delay = Math.round(1000 / fps);
  const outW = width * scale;
  const outH = height * scale;
  const palette = providedPalette ?? buildPalette(frames, { maxColors: 255 });
  if (palette.length > 255) throw new Error('La paleta global no puede superar 255 colores (el índice 0 es transparencia).');
  const globalPalette = [[0, 0, 0], ...palette];

  const gif = GIFEncoder({ initialCapacity: 1 << 20 });
  const totalPixels = outW * outH;
  let previous = null;

  for (let f = 0; f < frames.length; f += 1) {
    const rgba = frames[f];
    // Index at internal resolution (cheaper and identical after nearest upscaling).
    const internalIndex = applyPalette(rgba, palette, 'rgb565');
    const outIndex = new Uint8Array(totalPixels);
    // Transparent index 0; real palette indices are shifted by +1.
    if (f > 0) outIndex.fill(0);
    const first = f === 0;
    const prev = previous;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const si = y * width + x;
        const rgbaOffset = si * 4;
        if (!first && prev && !pixelDiffersAt(rgba, prev, rgbaOffset)) continue;
        const index = internalIndex[si] + 1;
        // Fill the scale x scale block.
        for (let dy = 0; dy < scale; dy += 1) {
          let di = ((y * scale + dy) * outW + x * scale);
          for (let dx = 0; dx < scale; dx += 1) {
            outIndex[di + dx] = index;
          }
        }
      }
    }

    if (f === 0) {
      gif.writeFrame(outIndex, outW, outH, { palette: globalPalette, delay, repeat: 0, dispose: 1 });
    } else {
      gif.writeFrame(outIndex, outW, outH, {
        delay,
        transparent: true,
        transparentIndex: 0,
        dispose: 1,
      });
    }
    previous = rgba;
  }

  gif.finish();
  const bytes = gif.bytes();
  return bytes;
}

/** Lightweight validation used before publishing a GIF. */
export function validateGif(bytes, { width, height, frameCount, fps }) {
  if (!bytes || bytes.length < 20) throw new Error('El GIF generado está vacío o truncado.');
  const header = String.fromCharCode(...bytes.slice(0, 6));
  if (header !== 'GIF89a') throw new Error(`Cabecera GIF inválida: ${header}`);
  const info = inspectGif(bytes, width, height);
  if (info.trailers !== 1 || bytes[bytes.length - 1] !== 0x3b) throw new Error('El GIF no termina con un único trailer 0x3B.');
  if (info.frames !== frameCount) throw new Error(`El GIF contiene ${info.frames} fotogramas y se esperaban ${frameCount}.`);
  // GIF delays are stored in centiseconds; gifenc rounds (1000 / fps) ms to 1/100 s.
  const expectedDelay = Math.round(Math.round(1000 / fps) / 10);
  if (info.delays.some((d) => d !== expectedDelay)) {
    throw new Error(`Los retrasos del GIF (${[...new Set(info.delays)].join(', ')} cs) no corresponden a ${fps} fps.`);
  }
  if (info.loop !== 0) throw new Error(`El GIF debe repetirse en bucle infinito (NETSCAPE repeat=0); se encontró repeat=${info.loop}.`);
  return { width: info.width, height: info.height, frames: info.frames, loop: info.loop, delay: expectedDelay, bytes: bytes.length };
}

/**
 * Walks the real GIF block structure (skipping data sub-blocks) instead of
 * scanning raw bytes, to count frames, read the NETSCAPE loop count and check
 * the trailer of the decoded file before it is published.
 */
function inspectGif(bytes, expectedWidth, expectedHeight) {
  if (bytes.length < 14) throw new Error('El GIF generado está vacío o truncado.');
  const header = String.fromCharCode(...bytes.slice(0, 6));
  if (header !== 'GIF89a' && header !== 'GIF87a') throw new Error(`Cabecera GIF inválida: ${header}`);
  const width = bytes[6] | (bytes[7] << 8);
  const height = bytes[8] | (bytes[9] << 8);
  if (width !== expectedWidth || height !== expectedHeight) {
    throw new Error(`Dimensiones GIF inesperadas: ${width}x${height} (se esperaban ${expectedWidth}x${expectedHeight}).`);
  }
  const packed = bytes[10];
  let pos = 13;
  if (packed & 0x80) pos += 3 * (1 << ((packed & 0x07) + 1));

  const delays = [];
  let frames = 0;
  let loop = null;
  let trailers = 0;

  const skipSubBlocks = () => {
    while (pos < bytes.length) {
      const size = bytes[pos];
      pos += 1;
      if (size === 0) return;
      pos += size;
    }
    throw new Error('Sub-bloque GIF truncado.');
  };

  while (pos < bytes.length) {
    const marker = bytes[pos];
    pos += 1;
    if (marker === 0x3b) {
      trailers += 1;
      break;
    }
    if (marker === 0x21) {
      const label = bytes[pos];
      pos += 1;
      if (label === 0xf9) {
        // Graphic Control Extension: size(0x04) packed delayLo delayHi transparentIndex terminator
        frames += 1;
        delays.push(bytes[pos + 2] | (bytes[pos + 3] << 8));
      } else if (label === 0xff) {
        const size = bytes[pos];
        const app = String.fromCharCode(...bytes.slice(pos + 1, pos + 1 + Math.min(size, 11)));
        pos += 1 + size;
        if (app === 'NETSCAPE2.0' || app === 'ANIMEXTS1.0') {
          // Sub-block: 0x03 0x01 <loops lo> <loops hi> 0x00
          if (bytes[pos] === 3 && bytes[pos + 1] === 1) loop = bytes[pos + 2] | (bytes[pos + 3] << 8);
        }
      }
      skipSubBlocks();
    } else if (marker === 0x2c) {
      // Image descriptor: 9 bytes, optional local color table, LZW min code size, data sub-blocks
      if (pos + 9 > bytes.length) throw new Error('Descriptor de imagen GIF truncado.');
      const imgPacked = bytes[pos + 8];
      pos += 9;
      if (imgPacked & 0x80) pos += 3 * (1 << ((imgPacked & 0x07) + 1));
      pos += 1;
      skipSubBlocks();
    } else {
      throw new Error(`Bloque GIF desconocido 0x${marker.toString(16)} en la posición ${pos - 1}.`);
    }
  }
  return { width, height, frames, delays, loop, trailers };
}

export { pixelsDiffer };
