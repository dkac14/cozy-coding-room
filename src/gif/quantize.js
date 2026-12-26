import gifenc from 'gifenc';

const { quantize } = gifenc;

/**
 * Builds a single 255-color global palette for a whole animation by sampling
 * frames across the loop. The 0th index is reserved for GIF transparency.
 */
export function buildPalette(frames, { maxColors = 255 } = {}) {
  if (frames.length === 0) throw new Error('No hay fotogramas para cuantizar.');
  const step = Math.max(1, Math.floor(frames.length / 10));
  const picked = [];
  for (let i = 0; i < frames.length; i += step) picked.push(frames[i]);
  if (!picked.includes(frames[frames.length - 1]) && frames.length > 1) picked.push(frames[frames.length - 1]);
  const sample = new Uint8Array(picked.length * picked[0].length);
  picked.forEach((frame, index) => sample.set(frame, index * frame.length));

  const palette = quantize(sample, maxColors, { format: 'rgb565', useSqrt: true });
  if (!palette.length) throw new Error('La cuantización devolvió una paleta vacía.');
  return palette;
}
