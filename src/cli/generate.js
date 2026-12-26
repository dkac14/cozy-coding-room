#!/usr/bin/env node
/**
 * Generates the GitHub activity GIF.
 *   npm run generate
 *   npm run simulate -- --state 2
 *   npm run simulate -- --commits 5 --prs 1 --issues 1 --reviews 1
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, assertProductionConfig } from '../config.js';
import { fetchActivity, GitHubApiError } from '../github/client.js';
import { recentLocalDays } from '../github/timezone.js';
import { computeActivity } from '../activity/score.js';
import { classifyActivity } from '../activity/classify.js';
import { getTheme } from '../scene/themes.js';
import { SceneRenderer } from '../scene/renderer.js';
import { encodeGif, validateGif } from '../gif/encode.js';

function parseArgs(argv) {
  const args = { simulate: false, state: null, counts: {}, out: null, scale: null, quiet: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--simulate') args.simulate = true;
    else if (a === '--quiet') args.quiet = true;
    else if (a === '--state') args.state = Number(argv[++i]);
    else if (a === '--commits') args.counts.commits = Number(argv[++i]);
    else if (a === '--prs') args.counts.prs = Number(argv[++i]);
    else if (a === '--issues') args.counts.issues = Number(argv[++i]);
    else if (a === '--reviews') args.counts.reviews = Number(argv[++i]);
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--scale') args.scale = Number(argv[++i]);
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a.startsWith('--')) throw new Error(`Opción desconocida: ${a}`);
  }
  return args;
}

const HELP = `Uso:
  npm run generate                         Actividad real de GitHub → output/coding-room.gif
  npm run generate -- --out ruta.gif       Cambia la salida
  npm run simulate -- --state 0|1|2|3      Datos simulados con el estado indicado
  npm run simulate -- --commits 4 --prs 1 --issues 1 --reviews 1
  npm run preview -- --state 2 [--frame N] Previsualiza un estado (PNG)
  npm run preview -- --state 2 --gif       Previsualiza un estado (GIF)
  npm run preview:all                      Hoja de contacto de los 4 estados

Variables de entorno: GITHUB_TOKEN, GITHUB_USERNAME, TIMEZONE, OUTPUT_PATH,
ACTIVITY_THRESHOLDS, GIF_SCALE, GIF_FPS, GIF_FRAMES, MAX_GIF_BYTES, TEST_MODE.
`;

const PRESETS = {
  0: [{ commits: 0 }, [1, 2, 0, 3, 1, 0]],
  1: [{ commits: 1 }, [0, 1, 0, 2, 1, 0]],
  2: [{ commits: 3, prs: 1, issues: 1 }, [2, 1, 0, 1, 2, 1]],
  3: [{ commits: 8, prs: 2, issues: 2, reviews: 2 }, [4, 1, 2, 3, 1, 2]],
};

/** Builds 7 days of plausible data (oldest -> today) for a desired state. */
export function buildSimulatedDays({ state = 2, counts = null, now = new Date(), timezone = 'America/Guayaquil' } = {}) {
  const ranges = recentLocalDays(now, timezone, 7);
  const preset = PRESETS[state];
  if (!preset) throw new Error(`Estado simulado inválido: ${state}`);
  const [todayPreset, previous] = preset;
  const today = counts && Object.keys(counts).length ? counts : todayPreset;
  const make = (countsObj) => ({
    commits: countsObj.commits ?? 0,
    prs: countsObj.prs ?? 0,
    issues: countsObj.issues ?? 0,
    reviews: countsObj.reviews ?? 0,
    restricted: countsObj.restricted ?? 0,
    totalContributions:
      (countsObj.commits ?? 0) + (countsObj.prs ?? 0) + (countsObj.issues ?? 0) + (countsObj.reviews ?? 0) + (countsObj.restricted ?? 0),
  });
  const days = ranges.map((range, i) => {
    const isToday = i === ranges.length - 1;
    const base = isToday ? make(today) : make({ commits: previous[i] });
    return { date: range.date, isToday, ...base };
  });
  // Previous days use lighter presets so a simulated state looks like a real
  // mix of quiet and busy days; today's counters decide the state.
  return days;
}

function outputPathFor(args, config) {
  if (!args.out) return config.outputPath;
  return path.isAbsolute(args.out) ? args.out : path.resolve(process.cwd(), args.out);
}

async function writeAtomic(filePath, bytes) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}`;
  try {
    await fs.writeFile(tmp, bytes);
    await fs.rename(tmp, filePath);
  } catch (error) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw error;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP);
    return;
  }
  const overrides = {};
  if (args.out) overrides.outputPath = args.out;
  if (args.scale) overrides.scale = args.scale;
  const config = loadConfig(process.env, overrides);
  const outPath = outputPathFor(args, config);
  const simulated = args.simulate || config.testMode;
  const now = new Date();

  let days;
  let modeLabel;
  if (simulated) {
    let simState = args.state ?? config.forceState ?? 2;
    if (![0, 1, 2, 3].includes(simState)) throw new Error('--state debe ser 0, 1, 2 o 3.');
    days = buildSimulatedDays({ state: simState, counts: args.counts, now, timezone: config.timezone });
    modeLabel = `simulación (estado solicitado ${simState})`;
  } else {
    assertProductionConfig(config);
    days = await fetchActivity(config, { now });
    modeLabel = `GitHub @${config.username}`;
  }

  const activity = computeActivity(days);
  let classification = classifyActivity(activity, config.thresholds);
  if (!simulated && config.forceState !== null) {
    classification = { ...classification, state: config.forceState, name: getTheme(config.forceState).name, forced: true };
  }
  if (simulated && args.state !== null && !Object.keys(args.counts).length && classification.state !== args.state) {
    // Presets are calibrated to land in their state; this guards against future threshold changes.
    console.warn(`Aviso: los datos simulados para el estado ${args.state} clasificaron como ${classification.state}.`);
  }

  const { state } = classification;
  const theme = getTheme(state);
  const renderer = new SceneRenderer(theme, { frameCount: config.gif.frames });
  const frames = renderer.renderAll();

  // Encode with the configured scale; fall back to smaller integer scales if the file is too big.
  const candidateScales = [...new Set([config.gif.scale, 2, 1])].filter((s) => s >= 1 && s <= config.gif.scale).sort((a, b) => b - a);
  let result = null;
  for (const scale of candidateScales) {
    const bytes = encodeGif(frames, { width: 360, height: 240, scale, fps: config.gif.fps });
    validateGif(bytes, { width: 360 * scale, height: 240 * scale, frameCount: config.gif.frames, fps: config.gif.fps });
    result = { bytes, scale, width: 360 * scale, height: 240 * scale };
    if (bytes.length <= config.gif.maxBytes) break;
  }
  if (!result) throw new Error('No se pudo generar el GIF.');
  if (result.bytes.length > config.gif.maxBytes) {
    console.warn(`Advertencia: el GIF (${result.bytes.length} bytes) supera MAX_GIF_BYTES=${config.gif.maxBytes}.`);
  }

  await writeAtomic(outPath, result.bytes);

  if (!args.quiet) {
    const t = activity.today;
    console.log(`Fuente: ${modeLabel}`);
    console.log(`Actividad de hoy (${config.timezone}): ${t.total} contribuciones · score ${activity.score}`);
    console.log(`  commits ${t.counts.commits} · PRs ${t.counts.prs} · issues ${t.counts.issues} · reviews ${t.counts.reviews}${t.scaled ? ' (conteos normalizados)' : ''}`);
    console.log(`Estado ${state} — ${theme.name} (${theme.id === 0 ? 'reposo' : 'activo'})`);
    console.log(`GIF: ${outPath}`);
    console.log(`  ${result.width}×${result.height} · ${config.gif.frames} fotogramas @ ${config.gif.fps} fps · ${(result.bytes.length / 1024).toFixed(1)} KB · escala ×${result.scale}`);
  }
}

const isEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  main().catch((error) => {
    if (error instanceof GitHubApiError) {
      console.error(`Error de GitHub: ${error.message}`);
      if (error.retryAfterMs) console.error(`Reintentar después de ${Math.ceil(error.retryAfterMs / 1000)} s.`);
      console.error('Se conserva el último GIF válido sin cambios.');
    } else {
      console.error(`Error: ${error.message}`);
    }
    process.exitCode = 1;
  });
}

export { parseArgs, writeAtomic, outputPathFor };
