#!/usr/bin/env node
/**
 * Visual preview CLI.
 *   npm run preview -- --state 2 --frame 30
 *   npm run preview:all
 *   npm run preview -- --state 3 --gif
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { loadConfig } from '../config.js';
import { THEMES, getTheme } from '../scene/themes.js';
import { SceneRenderer } from '../scene/renderer.js';
import { writePng, contactSheet, encodePng } from '../scene/png.js';

function parseArgs(argv) {
  const args = { all: false, gif: false, frames: null, state: null, frame: 0, out: null, scale: null, sheet: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--all') args.all = true;
    else if (a === '--gif') args.gif = true;
    else if (a === '--sheet') args.sheet = true;
    else if (a === '--state') args.state = Number(argv[++i]);
    else if (a === '--frame') args.frame = Number(argv[++i]);
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--scale') args.scale = Number(argv[++i]);
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig();
  const frameCount = config.gif.frames;
  const scale = args.scale ?? config.gif.scale;
  const previewDir = path.join(config.root, 'output', 'preview');
  await fs.mkdir(previewDir, { recursive: true });

  if (args.all) {
    const images = [];
    for (const state of [0, 1, 2, 3]) {
      const renderer = new SceneRenderer(getTheme(state), { frameCount });
      images.push(renderer.renderFrame(args.frame).data);
    }
    const sheet = contactSheet(
      images.map((data) => ({ width: 360, height: 240, data })),
      { cols: 2, factor: 2, gap: 10 },
    );
    const out = args.out ?? path.join(previewDir, 'all-states.png');
    await writePng(out, sheet, 1);
    console.log(`Hoja de contacto de los 4 estados: ${out}`);
    return;
  }

  const state = args.state ?? 2;
  if (![0, 1, 2, 3].includes(state)) throw new Error('--state debe ser 0, 1, 2 o 3.');
  const theme = getTheme(state);
  const renderer = new SceneRenderer(theme, { frameCount });

  if (args.gif) {
    const { encodeGif } = await import('../gif/encode.js');
    const frames = renderer.renderAll();
    const bytes = encodeGif(frames, { width: 360, height: 240, scale, fps: config.gif.fps, frameCount });
    const out = args.out ?? path.join(previewDir, `state-${state}.gif`);
    await fs.mkdir(path.dirname(out), { recursive: true });
    await fs.writeFile(out, bytes);
    console.log(`GIF de vista previa (estado ${state} ${theme.name}): ${out} (${(bytes.length / 1024).toFixed(1)} KB)`);
    return;
  }

  if (args.sheet) {
    const frames = [];
    const picks = [0, 10, 22, 28, 36, 48];
    for (const f of picks) frames.push(renderer.renderFrame(f).data);
    const sheet = contactSheet(
      frames.map((data) => ({ width: 360, height: 240, data })),
      { cols: 3, factor: 2, gap: 8 },
    );
    const out = args.out ?? path.join(previewDir, `state-${state}-sheet.png`);
    await writePng(out, sheet, 1);
    console.log(`Secuencia del estado ${state}: ${out}`);
    return;
  }

  const pb = renderer.renderFrame(args.frame);
  const out = args.out ?? path.join(previewDir, `state-${state}-f${args.frame}.png`);
  await writePng(out, pb, scale);
  console.log(`Fotograma ${args.frame} del estado ${state} (${theme.name}): ${out}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

export { parseArgs, encodePng };
