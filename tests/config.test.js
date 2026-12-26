import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadConfig, assertProductionConfig, assertValidTimezone, DEFAULT_OUTPUT } from '../src/config.js';

test('loadConfig aplica los valores por defecto', () => {
  const config = loadConfig({});
  assert.equal(config.timezone, 'America/Guayaquil');
  assert.equal(config.username, '');
  assert.equal(config.githubToken, '');
  assert.equal(config.testMode, false);
  assert.equal(config.forceState, null);
  assert.deepEqual(config.thresholds, { casual: 2, focus: 8 });
  assert.deepEqual(config.gif, { scale: 3, fps: 10, frames: 60, maxBytes: 3 * 1024 * 1024 });
  assert.equal(config.outputPath, path.join(config.root, DEFAULT_OUTPUT));
  assert.ok(config.outputPath.endsWith(path.join('output', 'coding-room.gif')));
});

test('loadConfig lee y convierte las variables de entorno', () => {
  const config = loadConfig({
    GITHUB_TOKEN: 'tok',
    GITHUB_USERNAME: 'octocat',
    TIMEZONE: 'Europe/Madrid',
    OUTPUT_PATH: './build/room.gif',
    ACTIVITY_THRESHOLDS: '3, 9.5',
    TEST_MODE: 'true',
    FORCE_STATE: '3',
    GIF_SCALE: '2',
    GIF_FPS: '12',
    GIF_FRAMES: '40',
    MAX_GIF_BYTES: '500000',
  });
  assert.equal(config.githubToken, 'tok');
  assert.equal(config.username, 'octocat');
  assert.equal(config.timezone, 'Europe/Madrid');
  assert.equal(config.outputPath, path.join(config.root, 'build', 'room.gif'));
  assert.deepEqual(config.thresholds, { casual: 3, focus: 9.5 });
  assert.equal(config.testMode, true);
  assert.equal(config.forceState, 3);
  assert.deepEqual(config.gif, { scale: 2, fps: 12, frames: 40, maxBytes: 500000 });
});

test('loadConfig acepta rutas absolutas y overrides explícitos', () => {
  const abs = path.resolve('C:/tmp/custom.gif');
  const config = loadConfig({ OUTPUT_PATH: abs, GIF_SCALE: '4' }, { outputPath: abs, scale: 2, thresholds: { casual: 1, focus: 4 } });
  assert.equal(config.outputPath, abs);
  assert.equal(config.gif.scale, 2);
  assert.deepEqual(config.thresholds, { casual: 1, focus: 4 });
});

test('loadConfig limita los valores numéricos a rangos seguros', () => {
  const config = loadConfig({ GIF_SCALE: '99', GIF_FPS: '1', GIF_FRAMES: '100000', MAX_GIF_BYTES: '10', FORCE_STATE: '9' });
  assert.equal(config.gif.scale, 4);
  assert.equal(config.gif.fps, 2);
  assert.equal(config.gif.frames, 240);
  assert.equal(config.gif.maxBytes, 100_000);
  assert.equal(config.forceState, 3);

  const fallback = loadConfig({ GIF_SCALE: 'abc', GIF_FPS: '', GIF_FRAMES: 'x' });
  assert.deepEqual(fallback.gif, { scale: 3, fps: 10, frames: 60, maxBytes: 3 * 1024 * 1024 });
});

test('ACTIVITY_THRESHOLDS inválido lanza un error claro', () => {
  for (const bad of ['2', '2,4,8', '8,2', '2,2', '0,5', '-1,4', 'a,b', '2,']) {
    assert.throws(() => loadConfig({ ACTIVITY_THRESHOLDS: bad }), /ACTIVITY_THRESHOLDS inválido/, `valor: ${bad}`);
  }
});

test('TIMEZONE inválido lanza un error claro', () => {
  assert.throws(() => loadConfig({ TIMEZONE: 'Marte/Olympus' }), /TIMEZONE inválido/);
  assert.throws(() => assertValidTimezone('Not/AZone'), /TIMEZONE inválido/);
  assert.doesNotThrow(() => assertValidTimezone('America/Guayaquil'));
});

test('assertProductionConfig exige token y usuario', () => {
  assert.throws(() => assertProductionConfig({ githubToken: '', username: '' }), /GITHUB_TOKEN, GITHUB_USERNAME/);
  assert.throws(() => assertProductionConfig({ githubToken: 'tok', username: '' }), /GITHUB_USERNAME/);
  assert.throws(() => assertProductionConfig({ githubToken: '', username: 'octocat' }), /GITHUB_TOKEN/);
  assert.doesNotThrow(() => assertProductionConfig({ githubToken: 'tok', username: 'octocat' }));
});
