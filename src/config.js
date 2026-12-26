import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const DEFAULT_OUTPUT = './output/coding-room.gif';

function bool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function int(value, fallback, { min = -Infinity, max = Infinity } = {}) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number.parseInt(String(value), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function thresholds(value) {
  const defaults = [2, 8];
  if (value === undefined || value === null || value === '') return { casual: defaults[0], focus: defaults[1] };
  const parts = String(value).split(',').map((v) => Number(v.trim()));
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n) || n <= 0) || parts[0] >= parts[1]) {
    throw new Error(`ACTIVITY_THRESHOLDS inválido: "${value}". Usa "T1,T2" con 0 < T1 < T2.`);
  }
  return { casual: parts[0], focus: parts[1] };
}

/**
 * Central configuration. Every value can be overridden with env vars or
 * explicit overrides (used by the preview/simulate CLIs).
 */
export function loadConfig(env = process.env, overrides = {}) {
  const rawOutput = overrides.outputPath ?? env.OUTPUT_PATH ?? DEFAULT_OUTPUT;
  const outputPath = path.isAbsolute(rawOutput) ? rawOutput : path.resolve(ROOT, rawOutput);

  const config = {
    root: ROOT,
    githubToken: overrides.githubToken ?? env.GITHUB_TOKEN ?? '',
    username: overrides.username ?? env.GITHUB_USERNAME ?? '',
    timezone: overrides.timezone ?? env.TIMEZONE ?? 'America/Guayaquil',
    outputPath,
    thresholds: overrides.thresholds ?? thresholds(env.ACTIVITY_THRESHOLDS),
    testMode: overrides.testMode ?? bool(env.TEST_MODE, false),
    forceState: overrides.forceState ?? (env.FORCE_STATE === '' || env.FORCE_STATE === undefined ? null : int(env.FORCE_STATE, null, { min: 0, max: 3 })),
    gif: {
      scale: overrides.scale ?? int(env.GIF_SCALE, 3, { min: 1, max: 4 }),
      fps: overrides.fps ?? int(env.GIF_FPS, 10, { min: 2, max: 30 }),
      frames: overrides.frames ?? int(env.GIF_FRAMES, 60, { min: 4, max: 240 }),
      maxBytes: overrides.maxBytes ?? int(env.MAX_GIF_BYTES, 3 * 1024 * 1024, { min: 100_000 }),
    },
  };

  assertValidTimezone(config.timezone);
  return config;
}

export function assertValidTimezone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
  } catch {
    throw new Error(`TIMEZONE inválido: "${timeZone}". Ejemplo válido: America/Guayaquil`);
  }
}

export function assertProductionConfig(config) {
  const missing = [];
  if (!config.githubToken) missing.push('GITHUB_TOKEN');
  if (!config.username) missing.push('GITHUB_USERNAME');
  if (missing.length) {
    throw new Error(
      `Faltan variables de entorno: ${missing.join(', ')}. Copia .env.example a .env o usa --simulate para probar sin credenciales.`,
    );
  }
}
