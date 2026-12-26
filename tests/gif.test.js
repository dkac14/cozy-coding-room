import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import gifenc from 'gifenc';
import { encodeGif, validateGif, pixelsDiffer } from '../src/gif/encode.js';
import { buildPalette } from '../src/gif/quantize.js';

const require = createRequire(import.meta.url);
const { GifReader } = require('omggif');
const { quantize } = gifenc;

const W = 12;
const H = 8;

function solid([r, g, b]) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i += 1) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return data;
}

function setPixel(frame, x, y, [r, g, b]) {
  const i = (y * W + x) * 4;
  frame[i] = r;
  frame[i + 1] = g;
  frame[i + 2] = b;
  frame[i + 3] = 255;
}

function sampleFrames() {
  const red = solid([255, 0, 0]);
  const redWithGreenDot = solid([255, 0, 0]);
  setPixel(redWithGreenDot, 3, 4, [0, 255, 0]);
  const blue = solid([0, 0, 255]);
  const blueCopy = solid([0, 0, 255]);
  return [red, redWithGreenDot, blue, blueCopy];
}

function decode(bytes) {
  const reader = new GifReader(Buffer.from(bytes));
  // Reuse one canvas across frames, as a real player does: omggif only writes
  // non-transparent pixels, leaving the previous frame visible underneath.
  const pixels = new Uint8ClampedArray(reader.width * reader.height * 4);
  const frames = [];
  for (let i = 0; i < reader.numFrames(); i += 1) {
    reader.decodeAndBlitFrameRGBA(i, pixels);
    frames.push(Uint8ClampedArray.from(pixels));
  }
  return { reader, frames };
}

function colorAt(rgba, width, x, y) {
  const i = (y * width + x) * 4;
  return [rgba[i], rgba[i + 1], rgba[i + 2]];
}

function assertColor(actual, expected, message) {
  for (let c = 0; c < 3; c += 1) {
    assert.ok(Math.abs(actual[c] - expected[c]) <= 12, `${message}: esperado ~${expected}, recibido ${actual}`);
  }
}

test('encodeGif produce un GIF89a en bucle, con delta frames y colores fieles', () => {
  const frames = sampleFrames();
  const bytes = encodeGif(frames, { width: W, height: H, scale: 2, fps: 10 });

  assert.equal(String.fromCharCode(...bytes.slice(0, 6)), 'GIF89a');
  const info = validateGif(bytes, { width: W * 2, height: H * 2, frameCount: 4, fps: 10 });
  assert.deepEqual(info, { width: 24, height: 16, frames: 4, loop: 0, delay: 10, bytes: bytes.length });

  const { reader, frames: decoded } = decode(bytes);
  assert.equal(reader.width, 24);
  assert.equal(reader.height, 16);
  assert.equal(reader.numFrames(), 4);
  for (let i = 0; i < 4; i += 1) {
    const frameInfo = reader.frameInfo(i);
    assert.equal(frameInfo.delay, 10, `retraso del fotograma ${i}`);
    assert.equal(frameInfo.disposal, 1, `disposal del fotograma ${i}`);
  }
  // Los fotogramas delta usan el índice 0 como transparencia.
  assert.equal(reader.frameInfo(0).transparent_index, null);
  assert.equal(reader.frameInfo(1).transparent_index, 0);

  // Nearest-neighbour ×2: el píxel (3,4) ocupa el bloque (6..7, 8..9).
  assertColor(colorAt(decoded[0], 24, 6, 8), [255, 0, 0], 'frame 0');
  assertColor(colorAt(decoded[0], 24, 22, 14), [255, 0, 0], 'frame 0 esquina');
  assertColor(colorAt(decoded[1], 24, 6, 8), [0, 255, 0], 'frame 1 punto verde');
  assertColor(colorAt(decoded[1], 24, 7, 9), [0, 255, 0], 'frame 1 punto verde (bloque)');
  assertColor(colorAt(decoded[1], 24, 0, 0), [255, 0, 0], 'frame 1 píxel transparente conserva el rojo');
  assertColor(colorAt(decoded[2], 24, 0, 0), [0, 0, 255], 'frame 2 azul');
  assertColor(colorAt(decoded[3], 24, 10, 10), [0, 0, 255], 'frame 3 azul');
});

test('los fotogramas delta son más pequeños que codificar cada fotograma completo', () => {
  const size = (frames) => encodeGif(frames, { width: W, height: H, scale: 1, fps: 10 }).length;
  const frames = sampleFrames();
  // Repetir el último fotograma no debería añadir casi nada con delta frames.
  const withHold = [...frames, solid([0, 0, 255]), solid([0, 0, 255]), solid([0, 0, 255])];
  const extra = size(withHold) - size(frames);
  const fullFrame = size([solid([0, 0, 255])]);
  assert.ok(extra < fullFrame * 2, `frames extra=${extra}, frame completo=${fullFrame}`);
});

test('validateGif rechaza dimensiones, número de fotogramas o fps incorrectos', () => {
  const bytes = encodeGif(sampleFrames(), { width: W, height: H, scale: 2, fps: 10 });
  assert.throws(() => validateGif(bytes, { width: 20, height: 16, frameCount: 4, fps: 10 }), /Dimensiones GIF inesperadas/);
  assert.throws(() => validateGif(bytes, { width: 24, height: 16, frameCount: 5, fps: 10 }), /contiene 4 fotogramas y se esperaban 5/);
  assert.throws(() => validateGif(bytes, { width: 24, height: 16, frameCount: 4, fps: 12 }), /retrasos del GIF/);
});

test('validateGif rechaza GIF truncados, con trailer ausente o sin bucle infinito', () => {
  const bytes = encodeGif(sampleFrames(), { width: W, height: H, scale: 2, fps: 10 });

  assert.throws(() => validateGif(bytes.slice(0, bytes.length - 12), { width: 24, height: 16, frameCount: 4, fps: 10 }), /truncad|trailer|Sub-bloque|GIF/i);
  assert.throws(() => validateGif(bytes.slice(0, 10), { width: 24, height: 16, frameCount: 4, fps: 10 }), /truncad|vacío/i);

  const noLoop = Uint8Array.from(bytes);
  const at = Buffer.from(noLoop).indexOf(Buffer.from('NETSCAPE2.0'));
  assert.ok(at > 0, 'debe existir la extensión NETSCAPE2.0');
  assert.equal(noLoop[at + 12], 0x01);
  noLoop[at + 13] = 3; // repeat = 3 en lugar de 0
  assert.throws(() => validateGif(noLoop, { width: 24, height: 16, frameCount: 4, fps: 10 }), /bucle infinito/);
});

test('encodeGif y buildPalette rechazan entradas vacías', () => {
  assert.throws(() => encodeGif([], { width: W, height: H }), /No hay fotogramas/);
  assert.throws(() => buildPalette([]), /No hay fotogramas/);
});

test('buildPalette respeta el límite de colores y pixelsDiffer detecta cambios', () => {
  const frames = sampleFrames();
  const palette = buildPalette(frames, { maxColors: 255 });
  assert.ok(palette.length > 0 && palette.length <= 255);
  for (const entry of palette) assert.equal(entry.length, 3);

  assert.equal(pixelsDiffer(frames[0], frames[2]), true);
  assert.equal(pixelsDiffer(frames[0], solid([255, 0, 0])), false);

  // El cuantizador usado por gifenc acepta nuestro formato de paleta.
  const small = quantize(frames[0], 16, { format: 'rgb565' });
  assert.ok(small.length > 0 && small.length <= 16);
});
