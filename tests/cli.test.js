import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateGif } from '../src/gif/encode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GENERATE = path.join(ROOT, 'src', 'cli', 'generate.js');

/** Runs the generator in a clean temp directory (so no local .env leaks in). */
function runGenerate(args, { cwd, env = {} }) {
  return spawnSync(process.execPath, [GENERATE, ...args], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GITHUB_TOKEN: '',
      GITHUB_USERNAME: '',
      TEST_MODE: 'false',
      FORCE_STATE: '',
      ACTIVITY_THRESHOLDS: '2,8',
      GIF_SCALE: '1',
      GIF_FPS: '10',
      GIF_FRAMES: '4',
      MAX_GIF_BYTES: '3145728',
      ...env,
    },
  });
}

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'cozy-room-'));
}

test('si faltan credenciales, generate falla sin tocar el último GIF válido', async () => {
  const dir = await tempDir();
  const out = path.join(dir, 'keep.gif');
  const previous = Buffer.from('previous-valid-gif-bytes');
  await fs.writeFile(out, previous);

  const result = runGenerate([], { cwd: dir, env: { OUTPUT_PATH: out } });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Faltan variables de entorno: GITHUB_TOKEN, GITHUB_USERNAME/);
  assert.deepEqual(await fs.readFile(out), previous, 'el GIF anterior debe conservarse intacto');
  assert.deepEqual((await fs.readdir(dir)).sort(), ['keep.gif'], 'no deben quedar archivos temporales');
});

test('--simulate genera un GIF válido con los fotogramas y el tamaño configurados', async () => {
  const dir = await tempDir();
  const out = path.join(dir, 'sim.gif');

  const result = runGenerate(['--simulate', '--state', '1'], { cwd: dir, env: { OUTPUT_PATH: out } });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Estado 1 — Casual Coding/);
  const bytes = await fs.readFile(out);
  const info = validateGif(bytes, { width: 360, height: 240, frameCount: 4, fps: 10 });
  assert.deepEqual(
    { width: info.width, height: info.height, frames: info.frames, loop: info.loop, delay: info.delay },
    { width: 360, height: 240, frames: 4, loop: 0, delay: 10 },
  );
  assert.deepEqual((await fs.readdir(dir)).sort(), ['sim.gif'], 'no deben quedar archivos temporales');
});

test('--simulate con conteos propios, --state y --out respeta los argumentos', async () => {
  const dir = await tempDir();
  const ignored = path.join(dir, 'ignored.gif');

  const result = runGenerate(['--simulate', '--state', '3', '--commits', '0', '--out', 'custom.gif', '--scale', '2'], {
    cwd: dir,
    env: { OUTPUT_PATH: ignored },
  });

  assert.equal(result.status, 0, result.stderr);
  // Sin contribuciones hoy, el estado solicitado 3 se degrada a reposo.
  assert.match(result.stdout, /Estado 0 — Resting/);
  const bytes = await fs.readFile(path.join(dir, 'custom.gif'));
  const info = validateGif(bytes, { width: 720, height: 480, frameCount: 4, fps: 10 });
  assert.equal(info.frames, 4);
  await assert.rejects(() => fs.access(ignored), 'no debe escribirse en OUTPUT_PATH si se pasó --out');
  assert.deepEqual((await fs.readdir(dir)).sort(), ['custom.gif']);
});

test('--simulate reemplaza atómicamente un GIF existente', async () => {
  const dir = await tempDir();
  const out = path.join(dir, 'room.gif');
  await fs.writeFile(out, Buffer.from('old-bytes'));

  const result = runGenerate(['--simulate', '--state', '0', '--quiet'], { cwd: dir, env: { OUTPUT_PATH: out } });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '', '--quiet no imprime salida');
  const bytes = await fs.readFile(out);
  assert.equal(String.fromCharCode(...bytes.slice(0, 6)), 'GIF89a');
  validateGif(bytes, { width: 360, height: 240, frameCount: 4, fps: 10 });
  assert.deepEqual((await fs.readdir(dir)).sort(), ['room.gif']);
});

test('las opciones desconocidas y los estados inválidos fallan con un mensaje claro', async () => {
  const dir = await tempDir();
  const unknown = runGenerate(['--simulate', '--nope'], { cwd: dir, env: { OUTPUT_PATH: path.join(dir, 'x.gif') } });
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /Opción desconocida: --nope/);

  const badState = runGenerate(['--simulate', '--state', '7'], { cwd: dir, env: { OUTPUT_PATH: path.join(dir, 'x.gif') } });
  assert.equal(badState.status, 1);
  assert.match(badState.stderr, /--state debe ser 0, 1, 2 o 3/);
  assert.deepEqual(await fs.readdir(dir), []);
});
